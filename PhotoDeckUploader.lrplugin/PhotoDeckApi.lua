--[[----------------------------------------------------------------------------
PhotoDeck API Client
Handles communication with PhotoDeck cloud functions

Copyright (c) PhotoDeck. All rights reserved.
------------------------------------------------------------------------------]]

local LrHttp = import 'LrHttp'
local LrFileUtils = import 'LrFileUtils'
local LrPathUtils = import 'LrPathUtils'

local PhotoDeckJson = require 'PhotoDeckJson'

local PhotoDeckApi = {}

-- API base URL
PhotoDeckApi.BASE_URL = 'https://us-central1-photodeck-881c2.cloudfunctions.net'

-- Timeout settings (in seconds)
PhotoDeckApi.DEFAULT_TIMEOUT = 30       -- For regular API calls
PhotoDeckApi.UPLOAD_TIMEOUT = 180       -- For image uploads (3 minutes)

-- Create authorization header
local function getAuthHeader(apiToken)
  return {
    { field = 'Authorization', value = 'Bearer ' .. apiToken },
    { field = 'Content-Type', value = 'application/json' },
  }
end

-- Make a GET request
local function httpGet(endpoint, apiToken, timeout)
  local url = PhotoDeckApi.BASE_URL .. endpoint
  local headers = getAuthHeader(apiToken)
  timeout = timeout or PhotoDeckApi.DEFAULT_TIMEOUT

  local response, httpHeaders = LrHttp.get(url, headers, timeout)

  if not response then
    return nil, 'Network error: Unable to connect to server'
  end

  local success, result = pcall(function()
    return PhotoDeckJson.decode(response)
  end)

  if not success then
    return nil, 'Invalid response from server'
  end

  if httpHeaders and httpHeaders.status and httpHeaders.status >= 400 then
    local errorMsg = result and result.error or ('HTTP Error: ' .. httpHeaders.status)
    return nil, errorMsg
  end

  return result, nil
end

-- Make a POST request
local function httpPost(endpoint, apiToken, data, timeout)
  local url = PhotoDeckApi.BASE_URL .. endpoint
  local headers = getAuthHeader(apiToken)
  local body = PhotoDeckJson.encode(data)
  timeout = timeout or PhotoDeckApi.DEFAULT_TIMEOUT

  local response, httpHeaders = LrHttp.post(url, body, headers, 'POST', timeout)

  if not response then
    return nil, 'Network error: Unable to connect to server'
  end

  local success, result = pcall(function()
    return PhotoDeckJson.decode(response)
  end)

  if not success then
    return nil, 'Invalid response from server'
  end

  if httpHeaders and httpHeaders.status and httpHeaders.status >= 400 then
    local errorMsg = result and result.error or ('HTTP Error: ' .. httpHeaders.status)
    return nil, errorMsg
  end

  return result, nil
end

-- Verify API token and get tenant info
function PhotoDeckApi.verifyToken(apiToken)
  local result, err = httpGet('/lightroomVerifyToken', apiToken)

  if err then
    return nil, err
  end

  if result and result.valid then
    return {
      tenantId = result.tenantId,
      tenantName = result.tenantName,
      permissions = result.permissions,
      lightroomEnabled = result.lightroomEnabled,
    }
  else
    return nil, result and result.error or 'Invalid token'
  end
end

-- List available galleries
function PhotoDeckApi.listGalleries(apiToken)
  local result, err = httpGet('/lightroomListGalleries', apiToken)

  if err then
    return nil, err
  end

  if result and result.success then
    return result.galleries, nil, result.tenantName
  else
    return nil, result and result.error or 'Failed to list galleries'
  end
end

-- Create a new gallery
function PhotoDeckApi.createGallery(apiToken, title, clientName, clientEmail, description, expirationDays)
  local data = {
    title = title,
    clientName = clientName,
    clientEmail = clientEmail,
    description = description,
    expirationDays = expirationDays or 30,
  }

  local result, err = httpPost('/lightroomCreateGallery', apiToken, data)

  if err then
    return nil, err
  end

  if result and result.success then
    return result.gallery, nil
  else
    return nil, result and result.error or 'Failed to create gallery'
  end
end

-- Upload an image to a gallery
function PhotoDeckApi.uploadImage(apiToken, galleryId, filePath, progressCallback)
  -- Read file content
  local fileHandle = io.open(filePath, 'rb')
  if not fileHandle then
    return nil, 'Cannot read file: ' .. filePath
  end

  local fileContent = fileHandle:read('*all')
  fileHandle:close()

  if not fileContent then
    return nil, 'Cannot read file content'
  end

  -- Get filename
  local filename = LrPathUtils.leafName(filePath)

  -- Encode to base64
  local base64Content = PhotoDeckApi.encodeBase64(fileContent)

  -- Determine MIME type
  local extension = LrPathUtils.extension(filePath):lower()
  local mimeTypes = {
    jpg = 'image/jpeg',
    jpeg = 'image/jpeg',
    png = 'image/png',
    tiff = 'image/tiff',
    tif = 'image/tiff',
    webp = 'image/webp',
  }
  local mimeType = mimeTypes[extension] or 'image/jpeg'

  -- Make upload request
  local data = {
    galleryId = galleryId,
    imageData = base64Content,
    filename = filename,
    mimeType = mimeType,
  }

  -- Use longer timeout for uploads
  local result, err = httpPost('/lightroomUploadImage', apiToken, data, PhotoDeckApi.UPLOAD_TIMEOUT)

  if err then
    return nil, err
  end

  if result and result.success then
    return {
      imageUrl = result.imageUrl,
      storagePath = result.storagePath,
    }, nil
  else
    return nil, result and result.error or 'Failed to upload image'
  end
end

-- Base64 encoding
function PhotoDeckApi.encodeBase64(data)
  local b64chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/'
  local result = {}
  local length = #data

  for i = 1, length, 3 do
    local b1 = data:byte(i)
    local b2 = data:byte(i + 1) or 0
    local b3 = data:byte(i + 2) or 0

    local n = b1 * 65536 + b2 * 256 + b3

    local c1 = math.floor(n / 262144) % 64 + 1
    local c2 = math.floor(n / 4096) % 64 + 1
    local c3 = math.floor(n / 64) % 64 + 1
    local c4 = n % 64 + 1

    table.insert(result, b64chars:sub(c1, c1))
    table.insert(result, b64chars:sub(c2, c2))

    if i + 1 <= length then
      table.insert(result, b64chars:sub(c3, c3))
    else
      table.insert(result, '=')
    end

    if i + 2 <= length then
      table.insert(result, b64chars:sub(c4, c4))
    else
      table.insert(result, '=')
    end
  end

  return table.concat(result)
end

-- List portfolio categories
function PhotoDeckApi.listPortfolioCategories(apiToken)
  local result, err = httpGet('/lightroomListPortfolioCategories', apiToken)

  if err then
    return nil, err
  end

  if result and result.success then
    return result.categories, nil, result.tenantName
  else
    return nil, result and result.error or 'Failed to list portfolio categories'
  end
end

-- Upload an image to portfolio
function PhotoDeckApi.uploadPortfolioImage(apiToken, categoryId, filePath, caption)
  -- Read file content
  local fileHandle = io.open(filePath, 'rb')
  if not fileHandle then
    return nil, 'Cannot read file: ' .. filePath
  end

  local fileContent = fileHandle:read('*all')
  fileHandle:close()

  if not fileContent then
    return nil, 'Cannot read file content'
  end

  -- Get filename
  local filename = LrPathUtils.leafName(filePath)

  -- Encode to base64
  local base64Content = PhotoDeckApi.encodeBase64(fileContent)

  -- Determine MIME type
  local extension = LrPathUtils.extension(filePath):lower()
  local mimeTypes = {
    jpg = 'image/jpeg',
    jpeg = 'image/jpeg',
    png = 'image/png',
    tiff = 'image/tiff',
    tif = 'image/tiff',
    webp = 'image/webp',
  }
  local mimeType = mimeTypes[extension] or 'image/jpeg'

  -- Make upload request
  local data = {
    categoryId = categoryId,
    imageData = base64Content,
    filename = filename,
    mimeType = mimeType,
    caption = caption,
  }

  -- Use longer timeout for uploads
  local result, err = httpPost('/lightroomUploadPortfolioImage', apiToken, data, PhotoDeckApi.UPLOAD_TIMEOUT)

  if err then
    return nil, err
  end

  if result and result.success then
    return {
      imageId = result.image.id,
      imageUrl = result.image.url,
      thumbnailUrl = result.image.thumbnailUrl,
      category = result.image.category,
    }, nil
  else
    return nil, result and result.error or 'Failed to upload portfolio image'
  end
end

return PhotoDeckApi
