# frozen_string_literal: true

require "json"
require "set"

# Ruby side of @gonurture/spelling. Reads the same generated word list as the
# TypeScript package (dictionary/dictionary.json), so a word is spelled the same
# in a Rails view, a mailer and a React page.
#
# For OUR copy only: never run it over what people wrote themselves.
module NurtureSpelling
  BRITISH = "en-GB"
  AMERICAN = "en-US"
  DEFAULT = BRITISH
  COOKIE = "nurture_spelling"
  COUNTRY_HEADERS = %w[HTTP_CF_IPCOUNTRY HTTP_X_VERCEL_IP_COUNTRY HTTP_X_COUNTRY_CODE].freeze

  DICTIONARY_PATH = File.expand_path("../../dictionary/dictionary.json", __dir__)
  DICTIONARY = JSON.parse(File.read(DICTIONARY_PATH))
  WORDS = DICTIONARY.fetch("words").freeze
  AMERICAN_COUNTRIES = DICTIONARY.fetch("americanSpellingCountries").to_set.freeze

  LETTERS = /\p{L}+/
  JOINED_BEFORE = %r{[\p{L}\p{N}_/@.\\#$]}
  JOINED_AFTER = %r{[\p{N}_/@\\]}
  LETTER_OR_DIGIT = /[\p{L}\p{N}]/

  module_function

  def american_word(word)
    american = WORDS[word.downcase]
    american && match_case(word, american)
  end

  def british_spelling?(text)
    each_word(text.to_s) { |word, _, _| return true if WORDS.key?(word.downcase) }
    false
  end

  def americanize(text)
    return text unless text.is_a?(String)

    out = +""
    last = 0
    each_word(text) do |word, start, finish|
      american = american_word(word)
      next unless american

      out << text[last...start] << american
      last = finish
    end
    return text if last.zero?

    out << text[last..]
    text.respond_to?(:html_safe?) && text.html_safe? ? out.html_safe : out
  end

  # Strings inside hashes and arrays too (an I18n subtree, a props hash).
  def deep_americanize(value)
    case value
    when String then americanize(value)
    when Hash then value.transform_values { |v| deep_americanize(v) }
    when Array then value.map { |v| deep_americanize(v) }
    else value
    end
  end

  def spell(text, spelling)
    spelling == AMERICAN ? americanize(text) : text
  end

  def parse(value)
    case value.to_s.strip.downcase.tr("_", "-")
    when "en-us", "us", "american" then AMERICAN
    when "en-gb", "gb", "uk", "british" then BRITISH
    end
  end

  def for_country(country)
    code = country.to_s.strip.upcase
    return nil unless code.match?(/\A[A-Z]{2}\z/)

    AMERICAN_COUNTRIES.include?(code) ? AMERICAN : BRITISH
  end

  # The one rule every app uses: the person's own choice, then the first valid
  # country (organisation, profile, request), then the fallback.
  def resolve(choice: nil, countries: [], fallback: DEFAULT)
    parse(choice) || countries.lazy.filter_map { |c| for_country(c) }.first || fallback
  end

  # Country from edge headers in a Rack env, or nil.
  def country_from_env(env)
    COUNTRY_HEADERS.each do |name|
      value = env[name].to_s.strip
      return value.upcase if value.match?(/\A[A-Za-z]{2}\z/) && !value.match?(/\A(XX|T1)\z/i)
    end
    nil
  end

  def match_case(source, target)
    return target if source == source.downcase
    return target.upcase if source.length > 1 && source == source.upcase
    return target[0].upcase + target[1..] if source[0] == source[0].upcase

    target
  end

  def each_word(text)
    text.to_enum(:scan, LETTERS).each do
      match = Regexp.last_match
      start = match.begin(0)
      finish = match.end(0)
      yield match[0], start, finish if standalone?(text, start, finish)
    end
  end

  def standalone?(text, start, finish)
    before = start.positive? ? text[start - 1] : nil
    after = text[finish]
    return false if before&.match?(JOINED_BEFORE)
    return true if after.nil?
    return false if after.match?(JOINED_AFTER)
    return false if after == "." && text[finish + 1].to_s.match?(LETTER_OR_DIGIT)

    true
  end

  private_class_method :match_case, :each_word, :standalone?
end

require_relative "nurture_spelling/i18n"
