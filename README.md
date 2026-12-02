# gigafill

A Chrome extension that fills job application forms from a profile you save once. It has built-in support for Tesla's careers site and falls back to reading field labels on other sites. It fills the fields and attaches your resume; you review each step and submit it yourself.

> gigafill is an independent personal project. It is not affiliated with, endorsed by, or sponsored by Tesla, Inc. "Tesla" is used only to describe which careers site the extension supports.

## Install

1. Clone or download this repo.
2. Open `chrome://extensions` and turn on **Developer mode**.
3. Click **Load unpacked** and choose this folder.
4. Pin gigafill, open it, and click **Edit profile**. Fill in each step, add your resume, and click **Save changes**.

## Use

- On a Tesla application, click **Fill this page** or press **Alt+Shift+F**. Do this on each step of the form.
- Or turn on **Fill automatically** to fill each step as it loads.
- Green outline: filled. Orange outline: a required field gigafill couldn't answer.
- After filling, the page message names the resume file it attached. **View** in the profile opens that exact file.
- gigafill never clicks Submit and never touches a CAPTCHA.

## How it works

- `content.js` matches Tesla's form fields by their internal names (for example `legal.legalImmigrationSponsorship`) and falls back to reading labels on other sites. It picks dates in Tesla's calendar widget, clicks "Add Profile Link" for LinkedIn, and attaches the stored resume to the upload field.
- `options.html` / `options.js` is the profile page. It follows the four steps of Tesla's application.
- `popup.html` / `popup.js` is the toolbar popup.
- Everything you enter is kept in `chrome.storage.local` in your browser. Nothing is sent anywhere else.

## Notes

- The agreement boxes (certification, privacy notice, arbitration) are only ticked if you turn that on in the profile. Ticking them means you agree to those terms.
- Tesla limits how many applications you can submit in a short time. Leave a break after every four or five.
