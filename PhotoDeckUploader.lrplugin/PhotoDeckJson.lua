--[[----------------------------------------------------------------------------
PhotoDeck JSON Parser
Simple JSON encoder/decoder for Lightroom plugin

This is a minimal JSON implementation suitable for the plugin's needs.
------------------------------------------------------------------------------]]

local PhotoDeckJson = {}

-- Encode Lua table to JSON string
function PhotoDeckJson.encode(value)
  local valueType = type(value)

  if value == nil then
    return 'null'
  elseif valueType == 'boolean' then
    return value and 'true' or 'false'
  elseif valueType == 'number' then
    return tostring(value)
  elseif valueType == 'string' then
    return '"' .. PhotoDeckJson.escapeString(value) .. '"'
  elseif valueType == 'table' then
    return PhotoDeckJson.encodeTable(value)
  else
    error('Cannot encode type: ' .. valueType)
  end
end

-- Escape special characters in strings
function PhotoDeckJson.escapeString(str)
  local escapeChars = {
    ['\\'] = '\\\\',
    ['"'] = '\\"',
    ['\n'] = '\\n',
    ['\r'] = '\\r',
    ['\t'] = '\\t',
    ['\b'] = '\\b',
    ['\f'] = '\\f',
  }

  return str:gsub('[\\"\n\r\t\b\f]', function(c)
    return escapeChars[c] or c
  end)
end

-- Encode a Lua table (array or object)
function PhotoDeckJson.encodeTable(tbl)
  -- Check if it's an array (sequential integer keys starting at 1)
  local isArray = true
  local maxIndex = 0
  for k, v in pairs(tbl) do
    if type(k) ~= 'number' or k <= 0 or math.floor(k) ~= k then
      isArray = false
      break
    end
    maxIndex = math.max(maxIndex, k)
  end

  if isArray and maxIndex > 0 then
    -- Verify it's a proper array (no gaps)
    for i = 1, maxIndex do
      if tbl[i] == nil then
        isArray = false
        break
      end
    end
  end

  if isArray and maxIndex > 0 then
    -- Encode as JSON array
    local parts = {}
    for i = 1, maxIndex do
      parts[i] = PhotoDeckJson.encode(tbl[i])
    end
    return '[' .. table.concat(parts, ',') .. ']'
  else
    -- Encode as JSON object
    local parts = {}
    for k, v in pairs(tbl) do
      local key = type(k) == 'string' and k or tostring(k)
      table.insert(parts, '"' .. PhotoDeckJson.escapeString(key) .. '":' .. PhotoDeckJson.encode(v))
    end
    return '{' .. table.concat(parts, ',') .. '}'
  end
end

-- Decode JSON string to Lua table
function PhotoDeckJson.decode(jsonStr)
  if not jsonStr or jsonStr == '' then
    return nil
  end

  local pos = 1
  local str = jsonStr

  local function skipWhitespace()
    while pos <= #str do
      local c = str:sub(pos, pos)
      if c == ' ' or c == '\t' or c == '\n' or c == '\r' then
        pos = pos + 1
      else
        break
      end
    end
  end

  local function parseValue()
    skipWhitespace()

    if pos > #str then
      error('Unexpected end of JSON')
    end

    local c = str:sub(pos, pos)

    if c == '"' then
      return parseString()
    elseif c == '{' then
      return parseObject()
    elseif c == '[' then
      return parseArray()
    elseif c == 't' then
      if str:sub(pos, pos + 3) == 'true' then
        pos = pos + 4
        return true
      end
      error('Invalid JSON: expected true')
    elseif c == 'f' then
      if str:sub(pos, pos + 4) == 'false' then
        pos = pos + 5
        return false
      end
      error('Invalid JSON: expected false')
    elseif c == 'n' then
      if str:sub(pos, pos + 3) == 'null' then
        pos = pos + 4
        return nil
      end
      error('Invalid JSON: expected null')
    elseif c == '-' or (c >= '0' and c <= '9') then
      return parseNumber()
    else
      error('Invalid JSON character: ' .. c)
    end
  end

  function parseString()
    pos = pos + 1 -- Skip opening quote
    local result = ''
    while pos <= #str do
      local c = str:sub(pos, pos)
      if c == '"' then
        pos = pos + 1
        return result
      elseif c == '\\' then
        pos = pos + 1
        local escaped = str:sub(pos, pos)
        if escaped == 'n' then
          result = result .. '\n'
        elseif escaped == 'r' then
          result = result .. '\r'
        elseif escaped == 't' then
          result = result .. '\t'
        elseif escaped == '"' then
          result = result .. '"'
        elseif escaped == '\\' then
          result = result .. '\\'
        elseif escaped == '/' then
          result = result .. '/'
        elseif escaped == 'u' then
          -- Unicode escape (simplified - just skip it)
          pos = pos + 4
          result = result .. '?'
        else
          result = result .. escaped
        end
        pos = pos + 1
      else
        result = result .. c
        pos = pos + 1
      end
    end
    error('Unterminated string')
  end

  function parseNumber()
    local startPos = pos
    if str:sub(pos, pos) == '-' then
      pos = pos + 1
    end
    while pos <= #str and str:sub(pos, pos):match('[0-9]') do
      pos = pos + 1
    end
    if pos <= #str and str:sub(pos, pos) == '.' then
      pos = pos + 1
      while pos <= #str and str:sub(pos, pos):match('[0-9]') do
        pos = pos + 1
      end
    end
    if pos <= #str and str:sub(pos, pos):lower() == 'e' then
      pos = pos + 1
      if pos <= #str and (str:sub(pos, pos) == '+' or str:sub(pos, pos) == '-') then
        pos = pos + 1
      end
      while pos <= #str and str:sub(pos, pos):match('[0-9]') do
        pos = pos + 1
      end
    end
    return tonumber(str:sub(startPos, pos - 1))
  end

  function parseArray()
    pos = pos + 1 -- Skip [
    local result = {}
    skipWhitespace()

    if str:sub(pos, pos) == ']' then
      pos = pos + 1
      return result
    end

    while true do
      table.insert(result, parseValue())
      skipWhitespace()

      local c = str:sub(pos, pos)
      if c == ']' then
        pos = pos + 1
        return result
      elseif c == ',' then
        pos = pos + 1
      else
        error('Expected , or ] in array')
      end
    end
  end

  function parseObject()
    pos = pos + 1 -- Skip {
    local result = {}
    skipWhitespace()

    if str:sub(pos, pos) == '}' then
      pos = pos + 1
      return result
    end

    while true do
      skipWhitespace()
      if str:sub(pos, pos) ~= '"' then
        error('Expected string key in object')
      end
      local key = parseString()
      skipWhitespace()

      if str:sub(pos, pos) ~= ':' then
        error('Expected : after key in object')
      end
      pos = pos + 1

      result[key] = parseValue()
      skipWhitespace()

      local c = str:sub(pos, pos)
      if c == '}' then
        pos = pos + 1
        return result
      elseif c == ',' then
        pos = pos + 1
      else
        error('Expected , or } in object')
      end
    end
  end

  local success, result = pcall(parseValue)
  if success then
    return result
  else
    return nil, result
  end
end

return PhotoDeckJson
