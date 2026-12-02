# ContactDesk

A vanilla JavaScript contact form and record management prototype with browser-local persistence.

## Run locally

```bash
git clone https://github.com/riceandcode/Simple-Contact-Form-with-Validation.git
cd Simple-Contact-Form-with-Validation
python -m http.server 8000
```
Open http://localhost:8000.

## Features

- Validated contact submissions
- Account and profile demonstration
- Search, filtering and record management
- Dashboard and privacy information

## Architecture

HTML pages, CSS, JavaScript and the favicon are located in the repository root. No build step is required.

## Limitations

LocalStorage is not a secure database or authentication system. Use sample data only. A production version requires backend authentication and authorization.

## Manual checks

Open each page, check browser console for missing assets, exercise validation and test registration and record editing.
