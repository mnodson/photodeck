PhotoDeck Uploader for Adobe Lightroom Classic
==============================================

Version: 1.1.0
Website: https://photodeck.us


OVERVIEW
--------

The PhotoDeck Uploader plugin allows you to export photos directly from
Adobe Lightroom Classic to your PhotoDeck galleries or portfolio. This
streamlines your workflow by eliminating the need to manually upload
images through the web interface.

Features:
- Upload photos to client galleries OR your public portfolio
- Upload to portfolio with category selection
- Create new galleries from within Lightroom
- Automatic image optimization (converted to WebP)
- Automatic thumbnail generation for portfolio uploads
- Batch upload support
- Progress tracking during uploads


REQUIREMENTS
------------

- Adobe Lightroom Classic CC 2015.7 or later (LR SDK 6.0+)
- PhotoDeck Premium or Enterprise subscription
- API token from PhotoDeck (see below)


INSTALLATION
------------

1. Download the PhotoDeckUploader.lrplugin folder

2. Move the folder to a permanent location on your computer
   (e.g., Documents/Lightroom Plugins/)

3. Open Lightroom Classic

4. Go to File > Plug-in Manager

5. Click the "Add" button at the bottom left

6. Navigate to and select the PhotoDeckUploader.lrplugin folder

7. Click "Add Plug-in"

8. The plugin should now appear in the list with a green checkmark


GETTING YOUR API TOKEN
----------------------

1. Log in to your PhotoDeck account

2. Go to Settings > Account Settings

3. Find the "Lightroom Integration" section

4. Click "Create API Token"

5. Give your token a name (e.g., "Studio Laptop")

6. IMPORTANT: Copy the token immediately - it will only be shown once!

7. Store the token securely (password manager recommended)


USING THE PLUGIN
----------------

1. In Lightroom, select the photos you want to upload

2. Go to File > Export (or press Ctrl/Cmd + Shift + E)

3. In the "Export To" dropdown at the top, select "PhotoDeck"

4. Enter your API token in the "API Token" field

5. Click "Verify Token" to connect to your account

6. Choose your upload destination:
   - "Client Gallery" - Upload to a private client gallery
   - "Portfolio" - Upload to your public portfolio website

7. For Client Gallery:
   - Select an existing gallery from the dropdown
   - Or click "Create New Gallery" to create one

8. For Portfolio:
   - Select a category from the dropdown (e.g., Weddings, Portraits)
   - Images will be added to your public portfolio under this category

9. Adjust any export settings (quality, size, etc.)

10. Click "Export"

11. Wait for the upload to complete - you'll see progress in the
    status bar


UPLOADING TO PORTFOLIO
----------------------

When you select "Portfolio" as the upload destination, images are added
directly to your public portfolio website under the selected category.

Key points:
- Images are automatically visible on your portfolio
- Thumbnails are generated automatically
- Images appear in the order they were uploaded
- You can manage visibility and order in your PhotoDeck admin panel

To change categories or manage portfolio images after upload, log in to
your PhotoDeck admin panel and navigate to Portfolio Management.


CREATING GALLERIES FROM LIGHTROOM
---------------------------------

1. After verifying your token, click "Create New Gallery"

2. Enter the gallery details:
   - Gallery Title (required)
   - Client Name (required)
   - Client Email (optional)
   - Description (optional)
   - Expiration period

3. Click "Create"

4. The new gallery will be automatically selected for upload


TROUBLESHOOTING
---------------

"Token verification failed"
- Double-check that you copied the entire token
- Make sure your token hasn't been revoked in PhotoDeck settings
- Check that you have an active Premium or Enterprise subscription

"Failed to upload image"
- Check your internet connection
- Verify the gallery hasn't expired
- Ensure you have available storage quota

"Gallery not appearing in dropdown"
- Click "Refresh" to reload the gallery list
- Make sure the gallery is active (not expired)

"Network error"
- Check your internet connection
- Try verifying the token again
- Ensure your firewall isn't blocking Lightroom


EXPORT SETTINGS
---------------

The plugin automatically converts images to WebP format at 85% quality
for optimal web display. The recommended export settings are:

- Format: JPEG (will be converted to WebP on upload)
- Quality: 85-100 (the plugin applies its own compression)
- Color Space: sRGB
- Resolution: 72 dpi
- Resize to fit: Your preference (e.g., long edge 2400px)


UNINSTALLING
------------

1. Go to File > Plug-in Manager

2. Select "PhotoDeck Uploader" from the list

3. Click "Remove"

4. Delete the PhotoDeckUploader.lrplugin folder from your computer


SUPPORT
-------

For questions or issues:

- Email: support@photodeck.us
- Website: https://photodeck.us/help
- Report issues: https://github.com/photodeck/lightroom-plugin/issues


LICENSE
-------

Copyright (c) PhotoDeck. All rights reserved.

This plugin is provided as-is for use with PhotoDeck services.
Redistribution or modification without permission is prohibited.
