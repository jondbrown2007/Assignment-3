# Groove Crate
 
A used 70s and 80s vinyl record store. The public page lists albums pulled live from a Firebase Realtime Database, and a password-protected admin dashboard lets the owner manage record labels and albums.
 
Built for Assignment 3 (Dynamic Website).
 
- **Live site:** [PASTE YOUR GITHUB PAGES URL]
- **Figma mockup:** https://www.figma.com/design/zysetYtriLI5HeF49BkUUW](https://www.figma.com/design/zysetYtriLI5HeF49BkUUW/GDES208-Assignment3-JonathanBrown?node-id=0-1&t=CZLY9f1JD5fz7C9L-1
- **Repository:** [PASTE YOUR GITHUB REPO URL]
 
## Features
 
### Public site (`index.html`)
- Albums load from Firebase and update live without a page refresh
- Filter by decade (1970s, 1980s) and by record label
- Search by album name or artist, and sort by year, name or price
- Album cards show the cover, name, artist, year, condition, label, price and a link to the label's website
- Sold records show a "Sold out" badge
- Missing or broken cover images fall back to a "No cover art yet" placeholder
- Long titles and artist names are clamped so cards stay the same size
- Loading skeletons, an empty state with "Clear filters", an error message if the database cannot be read, and "Load more" pagination
- Responsive layout for phone, tablet and desktop
 
### Login (`login.html`)
- Email and password login with Firebase Authentication
- Friendly error messages for wrong passwords, unknown users and invalid emails
- There is no sign-up page. Admin accounts are created manually in the Firebase console
 
### Admin dashboard (`admin.html`)
- Only available to logged-in users. Anyone else is redirected to the login page
- Full list, add, edit and delete for both **Labels** and **Albums**
- Images are added by pasting a URL or relative path into a text field (no file uploads or Firebase Storage), with a live preview
- Form validation with inline errors and success or failure messages
- A label cannot be deleted while albums still use it
 
## Tech stack
 
- HTML, CSS and vanilla JavaScript (no frameworks or build tools)
- Firebase Realtime Database
- Firebase Authentication (Email/Password)
- Firebase JavaScript SDK loaded from the official CDN as ES modules
- Hosted on GitHub Pages
- Fonts: Shrikhand and DM Sans (Google Fonts)
 
## Project structure
 
```
root
├── index.html            Public list of albums
├── login.html            Admin login
├── admin.html            Admin dashboard (labels and albums)
├── css/
│   └── style.css
├── js/
│   ├── firebase-config.js   Firebase setup, exports app, db and auth
│   ├── index.js             Public page logic
│   ├── login.js             Login logic
│   └── admin.js             Admin dashboard logic
└── images/
    └── labels/              Label logos
```
 
## Database structure
 
**labels/{id}**
 
| Field | Description |
|-------|-------------|
| id | Same as the record key |
| name | Label name, for example "Columbia Records" |
| picture | Logo image URL or relative path (can be empty) |
| url | Label website, for example "columbiarecords.com" (can be empty) |
 
**albums/{id}**
 
| Field | Description |
|-------|-------------|
| id | Same as the record key |
| name | Album title |
| artist | Artist name |
| release_year | Number |
| genre | Optional |
| condition | For example "NM" or "VG+" |
| price | Number |
| sold | true or false |
| picture | Cover image URL or relative path (can be empty) |
| url | Optional link |
| label_id | The id of a record in `labels` |
 
## Running locally
 
1. Clone the repository.
2. Open the `js/firebase-config.js` file and make sure the `firebaseConfig` values are your own project's values, including `databaseURL`.
3. Open the folder in VS Code and run the project with the **Live Server** extension. The Firebase modules will not load if you open the HTML files directly from the file system.
 
## Firebase setup
 
1. Create a Firebase project and a **Realtime Database**.
2. Enable **Authentication**, then **Sign-in method**, then **Email/Password**.
3. Create an admin user under **Authentication**, then **Users**.
4. Import the starting data using **Import JSON** at the database root.
5. Publish these security rules. Anyone can read, but only logged-in users can write:
 
```json
{
  "rules": {
    "labels": { ".read": true, ".write": "auth != null" },
    "albums": { ".read": true, ".write": "auth != null" }
  }
}
```
 
The Firebase web config values are not secrets. The security rules are what protect the data.
 
## Deploying to GitHub Pages
 
1. Push the project to GitHub.
2. In the repository, go to **Settings**, then **Pages**, choose **Deploy from a branch**, select `main` and the root folder, and save.
3. In the Firebase console, go to **Authentication**, then **Settings**, then **Authorized domains**, and add `your-username.github.io` so login works on the live site.
4. All file paths are relative, and image file names are lowercase, because GitHub Pages is case sensitive.
 
## Admin access for marking
 
- **Login page:** [PASTE YOUR LIVE URL]/login.html
- **Test account:** jondbrown2007@gmail.com
- **Password:** ADMIN1

## Design
 
The design was mocked up in Figma before coding, including how the layout handles few results, many results, long text, missing images, sold records, and loading and empty states. See the Figma link above.
 
Design direction: a 70s and 80s record shop. Walnut brown, mustard, burnt orange, avocado and teal, with sleeve-style cards and hard offset shadows.
 
## Credits and citations
 
- Firebase setup and SDK usage adapted from the official documentation: https://firebase.google.com/docs/database/web/start
- [ADD OTHER SOURCES, for example Firebase Authentication docs, CSS line-clamp or grid references, and the URL of each]
- Code was written with help from GitHub Copilot and reviewed and tested by the author. [EDIT THIS LINE TO MATCH YOUR COURSE'S AI POLICY]
- Album names, artists and labels are used as sample data for a student project. Cover images are used for demonstration purposes only.
