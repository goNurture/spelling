# frozen_string_literal: true
require "json"

Gem::Specification.new do |spec|
  spec.name = "nurture_spelling"
  spec.version = JSON.parse(File.read(File.expand_path("package.json", __dir__)))["version"]
  spec.summary = "British/American spelling for Nurture product copy, from one shared word list."
  spec.authors = ["Nurture"]
  spec.license = "UNLICENSED"
  spec.required_ruby_version = ">= 3.1"
  spec.files = Dir["ruby/lib/**/*.rb"] + ["dictionary/dictionary.json"]
  spec.require_paths = ["ruby/lib"]
end
