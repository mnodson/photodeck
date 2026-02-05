--[[----------------------------------------------------------------------------
PhotoDeck Uploader Plugin
Lightroom Classic plugin for uploading images to PhotoDeck galleries and portfolio

Copyright (c) PhotoDeck. All rights reserved.
------------------------------------------------------------------------------]]

return {
  LrSdkVersion = 6.0,
  LrSdkMinimumVersion = 6.0,

  LrToolkitIdentifier = 'us.photodeck.lightroom',
  LrPluginName = 'PhotoDeck Uploader',
  LrPluginInfoUrl = 'https://photodeck.us',

  LrExportServiceProvider = {
    title = 'PhotoDeck',
    file = 'PhotoDeckExportServiceProvider.lua',
  },

  VERSION = { major = 1, minor = 1, revision = 0, build = 6 },
}
