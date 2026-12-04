# frozen_string_literal: true

module NurtureSpelling
  # Makes Rails I18n answer in American spelling for the :"en-US" locale, from
  # the same British translations as :en. There is no en-US.yml to keep in step:
  #
  #   # config/initializers/spelling.rb
  #   I18n.available_locales = [:en, :"en-GB", :"en-US"]
  #   I18n.fallbacks = { "en-US": [:en], "en-GB": [:en] }   # with I18n::Backend::Fallbacks
  #   NurtureSpelling::I18nBackend.install!
  #
  # Translations are converted BEFORE interpolation, so a %{name} a person
  # typed is never respelled.
  module I18nBackend
    def self.install!(backend = ::I18n.backend)
      backend.class.prepend(self) unless backend.class < self
    end

    def translate(locale, key, options = ::I18n::EMPTY_HASH)
      return super unless locale.to_s == AMERICAN

      previous = Thread.current[:nurture_spelling_american]
      Thread.current[:nurture_spelling_american] = true
      begin
        super
      ensure
        Thread.current[:nurture_spelling_american] = previous
      end
    end

    protected

    def lookup(locale, key, scope = [], options = ::I18n::EMPTY_HASH)
      entry = super
      Thread.current[:nurture_spelling_american] ? NurtureSpelling.deep_americanize(entry) : entry
    end
  end
end
