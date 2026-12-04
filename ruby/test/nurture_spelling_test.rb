# frozen_string_literal: true

require "minitest/autorun"
require "i18n"
require "nurture_spelling"

class NurtureSpellingTest < Minitest::Test
  def test_americanize_keeps_case_and_leaves_identifiers
    assert_equal "Organization settings", NurtureSpelling.americanize("Organisation settings")
    assert_equal "COLOR", NurtureSpelling.americanize("COLOUR")
    assert_equal "Enrollment was canceled.", NurtureSpelling.americanize("Enrolment was cancelled.")
    assert_equal "/settings/organisation", NurtureSpelling.americanize("/settings/organisation")
    assert_equal "theme.colour", NurtureSpelling.americanize("theme.colour")
    same = "Analyses of emphasis: practice, program."
    assert_equal same, NurtureSpelling.americanize(same)
  end

  def test_resolve
    assert_equal "en-US", NurtureSpelling.resolve(countries: [nil, "us"])
    assert_equal "en-GB", NurtureSpelling.resolve(choice: "british", countries: ["US"])
    assert_equal "en-GB", NurtureSpelling.resolve
    assert_equal "US", NurtureSpelling.country_from_env("HTTP_CF_IPCOUNTRY" => "us")
    assert_nil NurtureSpelling.country_from_env("HTTP_CF_IPCOUNTRY" => "XX")
  end

  def test_i18n_backend_respells_before_interpolation
    I18n.backend = Class.new(I18n::Backend::Simple) { include I18n::Backend::Fallbacks }.new
    I18n.available_locales = [:en, :"en-US", :"en-GB"]
    I18n.fallbacks = I18n::Locale::Fallbacks.new(:"en-US" => [:en], :"en-GB" => [:en])
    I18n.backend.store_translations(:en, greeting: "Welcome to %{org}'s organisation", nested: { a: "Colour" })
    NurtureSpelling::I18nBackend.install!

    assert_equal "Welcome to Colourful's organization", I18n.t(:greeting, org: "Colourful", locale: :"en-US")
    assert_equal "Welcome to Colourful's organisation", I18n.t(:greeting, org: "Colourful", locale: :"en-GB")
    assert_equal({ a: "Color" }, I18n.t(:nested, locale: :"en-US"))
  end
end
