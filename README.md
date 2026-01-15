# Auto-fb-Unfollower Chrome Extension

A Chrome extension that helps you automatically unfollow pages and people on Facebook in batch mode with a clean, modern interface.

## Features

- 🎯 **Batch Selection**: Select multiple people/pages to unfollow at once
- ⚡ **One-Click Unfollow**: Automatically unfollow all selected items with a single click
- 📊 **Real-time Stats**: Track selected and unfollowed counts
- 🎨 **Modern UI**: Clean and intuitive interface
- ⏸️ **Pause/Resume**: Control the unfollowing process anytime

## Installation

### From Source

1. Download or clone this repository
2. Open Chrome and navigate to `chrome://extensions/`
3. Enable "Developer mode" in the top right corner
4. Click "Load unpacked"
5. Select the extension folder

## How to Use

1. Navigate to Facebook (any page where you see people/pages to unfollow)
2. Click the extension icon in your browser toolbar
3. Set the number of items you want to select (default: 50)
4. Click "1. Select People" to scan and select unfollowable items
5. Review the selection count
6. Click "2. Unfollow Selected" to start the unfollowing process
7. Use "Pause" to stop anytime, or "Clear Queue" to reset

## Permissions

This extension requires the following permissions:

- `activeTab`: To interact with Facebook pages
- `scripting`: To inject scripts for automation
- `storage`: To store preferences
- `https://www.facebook.com/*`: To work on Facebook domain

## Technical Details

- **Manifest Version**: 3
- **Compatible With**: Chrome/Edge/Brave and other Chromium-based browsers

## Files Structure

```
.
├── manifest.json       # Extension configuration
├── background.js       # Service worker
├── content.js          # Content script for Facebook pages
├── popup.html          # Extension popup UI
├── popup.js            # Popup logic
├── popup.css           # Popup styles
└── assets/             # Extension icons
```

## Disclaimer

This extension is for educational purposes. Use responsibly and in accordance with Facebook's Terms of Service. Automated actions may be subject to rate limiting or account restrictions.

## License

MIT License - Feel free to use and modify as needed.

## Contributing

Contributions are welcome! Feel free to open issues or submit pull requests.
