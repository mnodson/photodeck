--[[----------------------------------------------------------------------------
PhotoDeck Export Service Provider
Lightroom Classic export service for uploading to PhotoDeck galleries

Copyright (c) PhotoDeck. All rights reserved.
------------------------------------------------------------------------------]]

local LrView = import 'LrView'
local LrDialogs = import 'LrDialogs'
local LrFunctionContext = import 'LrFunctionContext'
local LrTasks = import 'LrTasks'
local LrFileUtils = import 'LrFileUtils'
local LrPathUtils = import 'LrPathUtils'
local LrBinding = import 'LrBinding'
local LrApplication = import 'LrApplication'

local PhotoDeckApi = require 'PhotoDeckApi'

local exportServiceProvider = {}

-- Plugin-wide settings key
exportServiceProvider.exportPresetFields = {
  { key = 'apiToken', default = '' },
  { key = 'uploadDestination', default = 'gallery' }, -- 'gallery' or 'portfolio'
  { key = 'selectedGalleryId', default = '' },
  { key = 'selectedGalleryTitle', default = '' },
  { key = 'selectedCategoryId', default = '' },
  { key = 'selectedCategoryName', default = '' },
  { key = 'tenantName', default = '' },
  { key = 'tokenVerified', default = false },
}

-- Don't allow service-specific settings
exportServiceProvider.hideSections = { 'exportLocation', 'fileNaming' }

-- Show file renaming section
exportServiceProvider.allowFileFormats = { 'JPEG' }
exportServiceProvider.allowColorSpaces = { 'sRGB' }

-- Export settings
exportServiceProvider.canExportVideo = false

-- Export destination
function exportServiceProvider.getDestinationSuffixForPublishedCollection(publishSettings, publishedCollection)
  return publishSettings.selectedGalleryTitle or 'PhotoDeck'
end

-- Section header
function exportServiceProvider.sectionsForTopOfDialog(viewFactory, propertyTable)
  local f = viewFactory
  local bind = LrView.bind

  return {
    {
      title = 'PhotoDeck Connection',
      synopsis = bind { key = 'tenantName', object = propertyTable },

      f:column {
        spacing = f:control_spacing(),
        fill_horizontal = 1,

        -- API Token Section
        f:row {
          f:static_text {
            title = 'API Token:',
            width = LrView.share 'label_width',
            width_in_chars = 14,
          },
          f:edit_field {
            value = bind 'apiToken',
            width_in_chars = 40,
            password = true,
            immediate = true,
          },
        },

        f:row {
          f:static_text {
            title = '',
            width = LrView.share 'label_width',
          },
          f:push_button {
            title = 'Verify Token',
            action = function(button)
              LrFunctionContext.callWithContext('verifyToken', function(context)
                LrDialogs.attachErrorDialogToFunctionContext(context)
                verifyApiToken(propertyTable)
              end)
            end,
          },
          f:static_text {
            title = bind {
              keys = { 'tokenVerified', 'tenantName' },
              operation = function(binder, values, fromTable)
                if values.tokenVerified and values.tenantName and values.tenantName ~= '' then
                  return 'Connected to: ' .. values.tenantName
                elseif values.tokenVerified then
                  return 'Connected'
                else
                  return ''
                end
              end,
            },
            text_color = LrColor('green'),
          },
        },

        -- Help text
        f:row {
          f:static_text {
            title = '',
            width = LrView.share 'label_width',
          },
          f:static_text {
            title = 'Get your API token from PhotoDeck Settings > Lightroom Integration',
            text_color = LrColor(0.5, 0.5, 0.5),
            font = '<system/small>',
          },
        },

        -- Separator
        f:separator { fill_horizontal = 1 },

        -- Upload Destination Selection
        f:row {
          f:static_text {
            title = 'Upload To:',
            width = LrView.share 'label_width',
          },
          f:popup_menu {
            value = bind 'uploadDestination',
            enabled = bind 'tokenVerified',
            width = 200,
            items = {
              { title = 'Client Gallery', value = 'gallery' },
              { title = 'Portfolio', value = 'portfolio' },
            },
          },
        },

        -- Separator
        f:separator { fill_horizontal = 1 },

        -- ==========================================
        -- Gallery Section (shown when destination is 'gallery')
        -- ==========================================
        f:view {
          visible = bind {
            key = 'uploadDestination',
            transform = function(value) return value == 'gallery' end,
          },
          f:column {
            spacing = f:control_spacing(),
            fill_horizontal = 1,

            f:row {
              f:static_text {
                title = 'Gallery:',
                width = LrView.share 'label_width',
                width_in_chars = 14,
              },
              f:popup_menu {
                value = bind 'selectedGalleryId',
                enabled = bind 'tokenVerified',
                width = 300,
                items = bind {
                  key = 'galleryList',
                  transform = function(value, fromTable)
                    if not value or #value == 0 then
                      return { { title = 'Select a gallery...', value = '' } }
                    end

                    local items = { { title = 'Select a gallery...', value = '' } }
                    for _, gallery in ipairs(value) do
                      table.insert(items, {
                        title = gallery.title .. ' (' .. (gallery.clientName or 'No client') .. ')',
                        value = gallery.id,
                      })
                    end
                    return items
                  end,
                },
              },
              f:push_button {
                title = 'Refresh',
                enabled = bind 'tokenVerified',
                action = function(button)
                  LrFunctionContext.callWithContext('refreshGalleries', function(context)
                    LrDialogs.attachErrorDialogToFunctionContext(context)
                    refreshGalleries(propertyTable)
                  end)
                end,
              },
            },

            -- Selected Gallery Info
            f:row {
              f:static_text {
                title = '',
                width = LrView.share 'label_width',
                width_in_chars = 14,
              },
              f:static_text {
                title = bind {
                  keys = { 'selectedGalleryId', 'galleryList' },
                  operation = function(binder, values, fromTable)
                    local galleryId = values.selectedGalleryId
                    local galleryList = values.galleryList
                    if galleryId and galleryId ~= '' and galleryList then
                      for _, g in ipairs(galleryList) do
                        if g.id == galleryId then
                          propertyTable.selectedGalleryTitle = g.title
                          local count = g.imageCount or 0
                          if count == 0 then
                            return 'Empty'
                          elseif count == 1 then
                            return '1 image'
                          else
                            return count .. ' images'
                          end
                        end
                      end
                      -- Gallery not found in list yet (newly created)
                      return 'New'
                    end
                    return ''
                  end,
                },
                text_color = LrColor(0.5, 0.5, 0.5),
                font = '<system/small>',
                width_in_chars = 12,
              },
            },

            -- Create New Gallery
            f:row {
              f:static_text {
                title = 'Or create new:',
                width = LrView.share 'label_width',
                width_in_chars = 14,
              },
              f:push_button {
                title = 'Create New Gallery',
                enabled = bind 'tokenVerified',
                action = function(button)
                  LrFunctionContext.callWithContext('createGallery', function(context)
                    LrDialogs.attachErrorDialogToFunctionContext(context)
                    showCreateGalleryDialog(propertyTable)
                  end)
                end,
              },
            },
          },
        },

        -- ==========================================
        -- Portfolio Section (shown when destination is 'portfolio')
        -- ==========================================
        f:view {
          visible = bind {
            key = 'uploadDestination',
            transform = function(value) return value == 'portfolio' end,
          },
          f:column {
            spacing = f:control_spacing(),
            fill_horizontal = 1,

            f:row {
              f:static_text {
                title = 'Category:',
                width = LrView.share 'label_width',
                width_in_chars = 14,
              },
              f:popup_menu {
                value = bind 'selectedCategoryId',
                enabled = bind 'tokenVerified',
                width = 300,
                items = bind {
                  key = 'categoryList',
                  transform = function(value, fromTable)
                    if not value or #value == 0 then
                      return { { title = 'Select a category...', value = '' } }
                    end

                    local items = { { title = 'Select a category...', value = '' } }
                    for _, category in ipairs(value) do
                      table.insert(items, {
                        title = category.name,
                        value = category.id,
                      })
                    end
                    return items
                  end,
                },
              },
              f:push_button {
                title = 'Refresh',
                enabled = bind 'tokenVerified',
                action = function(button)
                  LrFunctionContext.callWithContext('refreshCategories', function(context)
                    LrDialogs.attachErrorDialogToFunctionContext(context)
                    refreshCategories(propertyTable)
                  end)
                end,
              },
            },

            -- Portfolio info text
            f:row {
              f:static_text {
                title = '',
                width = LrView.share 'label_width',
                width_in_chars = 14,
              },
              f:static_text {
                title = bind {
                  keys = { 'selectedCategoryId', 'categoryList' },
                  operation = function(binder, values, fromTable)
                    local categoryId = values.selectedCategoryId
                    local categoryList = values.categoryList
                    if categoryId and categoryId ~= '' and categoryList then
                      for _, c in ipairs(categoryList) do
                        if c.id == categoryId then
                          propertyTable.selectedCategoryName = c.name
                          return 'Adds to public portfolio'
                        end
                      end
                    end
                    return ''
                  end,
                },
                text_color = LrColor(0.5, 0.5, 0.5),
                font = '<system/small>',
                width_in_chars = 24,
              },
            },
          },
        },
      },
    },
  }
end

-- Verify API token
function verifyApiToken(propertyTable)
  local apiToken = propertyTable.apiToken

  if not apiToken or apiToken == '' then
    LrDialogs.message('Error', 'Please enter your API token.', 'warning')
    return
  end

  LrFunctionContext.callWithContext('verifyTokenWithProgress', function(context)
    local progressScope = LrDialogs.showModalProgressDialog({
      title = 'Verifying Token',
      caption = 'Connecting to PhotoDeck...',
      cannotCancel = true,
      functionContext = context,
    })

    LrTasks.startAsyncTask(function()
      local result, err = PhotoDeckApi.verifyToken(apiToken)

      if err then
        progressScope:done()
        LrDialogs.message('Verification Failed', err, 'warning')
        propertyTable.tokenVerified = false
        propertyTable.tenantName = ''
        return
      end

      if result then
        propertyTable.tokenVerified = true
        propertyTable.tenantName = result.tenantName or ''

        if not result.lightroomEnabled then
          progressScope:done()
          LrDialogs.message('Subscription Required',
            'Lightroom integration requires a Premium or Enterprise subscription.',
            'warning')
          propertyTable.tokenVerified = false
          return
        end

        progressScope:setCaption('Loading galleries...')

        -- Load galleries
        local galleries, galleriesErr, tenantName = PhotoDeckApi.listGalleries(apiToken)

        if not galleriesErr and galleries then
          propertyTable.galleryList = galleries
          if tenantName then
            propertyTable.tenantName = tenantName
          end
        end

        progressScope:setCaption('Loading portfolio categories...')

        -- Load portfolio categories
        local categories, categoriesErr = PhotoDeckApi.listPortfolioCategories(apiToken)

        progressScope:done()

        if not categoriesErr and categories then
          propertyTable.categoryList = categories
        end

        LrDialogs.message('Success', 'Connected to ' .. (result.tenantName or 'PhotoDeck'), 'info')
      else
        progressScope:done()
      end
    end)
  end)
end

-- Refresh gallery list
function refreshGalleries(propertyTable)
  local apiToken = propertyTable.apiToken

  if not apiToken or apiToken == '' then
    return
  end

  LrFunctionContext.callWithContext('refreshGalleriesWithProgress', function(context)
    local progressScope = LrDialogs.showModalProgressDialog({
      title = 'Refreshing',
      caption = 'Loading galleries...',
      cannotCancel = true,
      functionContext = context,
    })

    LrTasks.startAsyncTask(function()
      local galleries, err, tenantName = PhotoDeckApi.listGalleries(apiToken)

      progressScope:done()

      if err then
        LrDialogs.message('Error', 'Failed to load galleries: ' .. err, 'warning')
        return
      end

      propertyTable.galleryList = galleries or {}

      if tenantName then
        propertyTable.tenantName = tenantName
      end
    end)
  end)
end

-- Refresh portfolio categories list
function refreshCategories(propertyTable)
  local apiToken = propertyTable.apiToken

  if not apiToken or apiToken == '' then
    return
  end

  LrFunctionContext.callWithContext('refreshCategoriesWithProgress', function(context)
    local progressScope = LrDialogs.showModalProgressDialog({
      title = 'Refreshing',
      caption = 'Loading portfolio categories...',
      cannotCancel = true,
      functionContext = context,
    })

    LrTasks.startAsyncTask(function()
      local categories, err, tenantName = PhotoDeckApi.listPortfolioCategories(apiToken)

      progressScope:done()

      if err then
        LrDialogs.message('Error', 'Failed to load categories: ' .. err, 'warning')
        return
      end

      propertyTable.categoryList = categories or {}

      if tenantName then
        propertyTable.tenantName = tenantName
      end
    end)
  end)
end

-- Show create gallery dialog
function showCreateGalleryDialog(propertyTable)
  -- Store dialog values in outer scope so they're accessible after dialog closes
  local dialogProps = {
    title = '',
    clientName = '',
    clientEmail = '',
    description = '',
    expirationDays = 30,
  }

  LrFunctionContext.callWithContext('createGalleryDialog', function(context)
    local f = LrView.osFactory()
    local props = LrBinding.makePropertyTable(context)

    -- Initialize props
    props.title = dialogProps.title
    props.clientName = dialogProps.clientName
    props.clientEmail = dialogProps.clientEmail
    props.description = dialogProps.description
    props.expirationDays = dialogProps.expirationDays

    local contents = f:column {
      spacing = f:control_spacing(),
      bind_to_object = props,

      f:row {
        f:static_text { title = 'Gallery Title:', width = 100 },
        f:edit_field { value = LrView.bind 'title', width_in_chars = 30 },
      },
      f:row {
        f:static_text { title = 'Client Name:', width = 100 },
        f:edit_field { value = LrView.bind 'clientName', width_in_chars = 30 },
      },
      f:row {
        f:static_text { title = 'Client Email:', width = 100 },
        f:edit_field { value = LrView.bind 'clientEmail', width_in_chars = 30 },
      },
      f:row {
        f:static_text { title = 'Description:', width = 100 },
        f:edit_field {
          value = LrView.bind 'description',
          width_in_chars = 30,
          height_in_lines = 3,
        },
      },
      f:row {
        f:static_text { title = 'Expires in:', width = 100 },
        f:popup_menu {
          value = LrView.bind 'expirationDays',
          items = {
            { title = '7 days', value = 7 },
            { title = '14 days', value = 14 },
            { title = '30 days', value = 30 },
            { title = '60 days', value = 60 },
            { title = '90 days', value = 90 },
          },
        },
      },
    }

    local result = LrDialogs.presentModalDialog({
      title = 'Create New Gallery',
      contents = contents,
      actionVerb = 'Create',
    })

    if result == 'ok' then
      -- Copy values back from props
      dialogProps.title = props.title
      dialogProps.clientName = props.clientName
      dialogProps.clientEmail = props.clientEmail
      dialogProps.description = props.description
      dialogProps.expirationDays = props.expirationDays

      -- Create the gallery
      createGallery(
        propertyTable,
        dialogProps.title,
        dialogProps.clientName,
        dialogProps.clientEmail,
        dialogProps.description,
        dialogProps.expirationDays
      )
    end
  end)
end

-- Create a new gallery
function createGallery(propertyTable, title, clientName, clientEmail, description, expirationDays)
  if not title or title == '' then
    LrDialogs.message('Error', 'Gallery title is required.', 'warning')
    return
  end

  if not clientName or clientName == '' then
    LrDialogs.message('Error', 'Client name is required.', 'warning')
    return
  end

  LrFunctionContext.callWithContext('createGalleryWithProgress', function(context)
    local progressScope = LrDialogs.showModalProgressDialog({
      title = 'Creating Gallery',
      caption = 'Creating "' .. title .. '"...',
      cannotCancel = true,
      functionContext = context,
    })

    LrTasks.startAsyncTask(function()
      progressScope:setCaption('Connecting to PhotoDeck...')

      local gallery, err = PhotoDeckApi.createGallery(
        propertyTable.apiToken,
        title,
        clientName,
        clientEmail,
        description,
        expirationDays
      )

      if err then
        progressScope:done()
        LrDialogs.message('Error', 'Failed to create gallery: ' .. err, 'warning')
        return
      end

      if gallery then
        progressScope:setCaption('Gallery created! Loading galleries...')

        -- Refresh galleries list
        local galleries, refreshErr, tenantName = PhotoDeckApi.listGalleries(propertyTable.apiToken)

        if not refreshErr and galleries then
          propertyTable.galleryList = galleries
          if tenantName then
            propertyTable.tenantName = tenantName
          end
        end

        progressScope:done()

        -- Select the new gallery
        propertyTable.selectedGalleryId = gallery.id
        propertyTable.selectedGalleryTitle = gallery.title

        LrDialogs.message('Success', 'Gallery "' .. gallery.title .. '" created and selected!', 'info')
      else
        progressScope:done()
      end
    end)
  end)
end

-- Check if export can proceed
function exportServiceProvider.updateExportSettings(exportSettings)
  -- Ensure required settings are present
  if not exportSettings.apiToken or exportSettings.apiToken == '' then
    return nil, 'Please enter and verify your API token.'
  end

  local destination = exportSettings.uploadDestination or 'gallery'

  if destination == 'gallery' then
    if not exportSettings.selectedGalleryId or exportSettings.selectedGalleryId == '' then
      return nil, 'Please select a gallery.'
    end
  elseif destination == 'portfolio' then
    if not exportSettings.selectedCategoryId or exportSettings.selectedCategoryId == '' then
      return nil, 'Please select a portfolio category.'
    end
  end

  return exportSettings
end

-- Process rendered photos
function exportServiceProvider.processRenderedPhotos(functionContext, exportContext)
  local exportSession = exportContext.exportSession
  local exportSettings = exportContext.propertyTable
  local nPhotos = exportSession:countRenditions()

  local apiToken = exportSettings.apiToken
  local uploadDestination = exportSettings.uploadDestination or 'gallery'
  local galleryId = exportSettings.selectedGalleryId
  local categoryId = exportSettings.selectedCategoryId

  if not apiToken or apiToken == '' then
    LrDialogs.message('Error', 'API token is not configured.', 'critical')
    return
  end

  -- Validate based on destination
  if uploadDestination == 'gallery' then
    if not galleryId or galleryId == '' then
      LrDialogs.message('Error', 'No gallery selected.', 'critical')
      return
    end
  elseif uploadDestination == 'portfolio' then
    if not categoryId or categoryId == '' then
      LrDialogs.message('Error', 'No portfolio category selected.', 'critical')
      return
    end
  end

  -- Determine progress title based on destination
  local progressTitle
  if uploadDestination == 'portfolio' then
    local categoryName = exportSettings.selectedCategoryName or categoryId
    progressTitle = string.format('Uploading %d photos to Portfolio (%s)', nPhotos, categoryName)
  else
    progressTitle = string.format('Uploading %d photos to PhotoDeck', nPhotos)
  end

  local progressScope = exportContext:configureProgress {
    title = progressTitle,
  }

  local successCount = 0
  local failCount = 0
  local errors = {}

  for i, rendition in exportSession:renditions { stopIfCanceled = true } do
    progressScope:setPortionComplete((i - 1) / nPhotos)

    local success, pathOrMessage = rendition:waitForRender()

    if progressScope:isCanceled() then
      break
    end

    if success then
      local filePath = pathOrMessage

      -- Upload based on destination
      progressScope:setCaption(string.format('Uploading %d of %d: %s',
        i, nPhotos, LrPathUtils.leafName(filePath)))

      local result, err

      if uploadDestination == 'portfolio' then
        -- Upload to portfolio
        result, err = PhotoDeckApi.uploadPortfolioImage(apiToken, categoryId, filePath, nil)
      else
        -- Upload to gallery
        result, err = PhotoDeckApi.uploadImage(apiToken, galleryId, filePath)
      end

      if result then
        successCount = successCount + 1
      else
        failCount = failCount + 1
        table.insert(errors, LrPathUtils.leafName(filePath) .. ': ' .. (err or 'Unknown error'))
      end

      -- Clean up temp file
      LrFileUtils.delete(filePath)
    else
      failCount = failCount + 1
      table.insert(errors, 'Render failed: ' .. (pathOrMessage or 'Unknown error'))
    end
  end

  progressScope:done()

  -- Show summary
  local message
  local destinationName = uploadDestination == 'portfolio' and 'Portfolio' or 'PhotoDeck'

  if failCount == 0 then
    message = string.format('Successfully uploaded %d photo(s) to %s!', successCount, destinationName)
    LrDialogs.message('Upload Complete', message, 'info')
  else
    message = string.format('Uploaded %d photo(s). %d failed.', successCount, failCount)
    if #errors > 0 then
      message = message .. '\n\nErrors:\n' .. table.concat(errors, '\n')
    end
    LrDialogs.message('Upload Complete', message, 'warning')
  end
end

-- Color helper for Lightroom
function LrColor(r, g, b)
  if type(r) == 'string' then
    if r == 'green' then return LrColor(0.2, 0.7, 0.2) end
    if r == 'red' then return LrColor(0.8, 0.2, 0.2) end
    return nil
  end
  return { r or 0, g or 0, b or 0 }
end

return exportServiceProvider
