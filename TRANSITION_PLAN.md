# Serva: Electron to Firebase Web App Transition Plan

**Project Goal:** To migrate the Serva personal finance application from a standalone Electron desktop app to a scalable, cloud-native web application hosted on Firebase, using Firestore for data storage and Firebase Authentication for user management.

**Current Status:** **Phase 0: Planning** - This document has been created. The next step is to begin **Phase 1: Firebase Setup & Integration**.

---

## Architecture Overview


### Current Architecture (Electron)

```mermaid
graph TD
    A[User] --> B{React UI};
    B --> C{IPC [Inter-Process Communication]};
    C --> D[Electron Main Process [electron.js]];
    D --> E[bcryptjs for Auth];
    D --> F[electron-store for User List];
    D --> G[Local Filesystem [.json] for User Data];
```

### Target Architecture (Firebase)

```mermaid
graph TD
    A[User] --> B{React UI on Firebase Hosting};
    B --> C{Firebase SDK};
    C --> D[Firebase Authentication];
    C --> E[Firestore Database];
```

---

## Detailed Transition Plan

### Phase 1: Firebase Setup & Integration

#### 1.1: Set up a new Firebase project
*   **Action:** Go to the [Firebase Console](https://console.firebase.google.com/) and create a new project.
*   **Configuration:**
    *   Enable **Firestore Database**. Start in "test mode" for initial development.
    *   Enable **Authentication**. Add the "Email/Password" sign-in provider.
*   **Deliverable:** A new Firebase project is ready.

#### 1.2: Integrate Firebase into the React Application
*   **Action:** In the Firebase project settings, register a new "Web app".
*   **Action:** Copy the `firebaseConfig` object provided.
*   **Action:** Install the Firebase SDK: `npm install firebase`.
*   **Action:** Create a new file: `src/firebase.js`.
    *   **Content:**
        ```javascript
        // src/firebase.js
        import { initializeApp } from "firebase/app";
        import { getAuth } from "firebase/auth";
        import { getFirestore } from "firebase/firestore";

        // Your web app's Firebase configuration
        // IMPORTANT: These values will be filled in during the implementation step.
        const firebaseConfig = {
          apiKey: "YOUR_API_KEY",
          authDomain: "YOUR_AUTH_DOMAIN",
          projectId: "YOUR_PROJECT_ID",
          storageBucket: "YOUR_STORAGE_BUCKET",
          messagingSenderId: "YOUR_MESSAGING_SENDER_ID",
          appId: "YOUR_APP_ID"
        };

        // Initialize Firebase
        const app = initializeApp(firebaseConfig);
        export const auth = getAuth(app);
        export const db = getFirestore(app);
        ```
*   **Action:** Add the actual Firebase config values to `src/firebase.js`.
*   **Deliverable:** The React app is connected to the Firebase project.

---

### Phase 2: Authentication

#### 2.1: Replace Local Auth with Firebase Authentication
*   **Goal:** Remove dependency on `electron.js` for user creation and verification.
*   **Action:** Uninstall `bcryptjs`: `npm uninstall bcryptjs`.
*   **Action:** Refactor `src/features/authentication/components/SignupView.js`.
    *   Remove calls to `window.api.storage.createUser`.
    *   Import `auth` from `src/firebase.js` and `createUserWithEmailAndPassword` from `firebase/auth`.
    *   Implement the signup logic using Firebase.
*   **Action:** Refactor `src/features/authentication/components/LoginView.js`.
    *   Remove calls to `window.api.storage.verifyPassword` and other local storage functions.
    *   Import `auth` from `src/firebase.js` and `signInWithEmailAndPassword` from `firebase/auth`.
    *   Implement the login logic using Firebase.
*   **Action:** Refactor `App.js` for auth state management.
    *   Import `auth` from `src/firebase.js` and `onAuthStateChanged` from `firebase/auth`.
    *   Use the `onAuthStateChanged` listener to set the user state, replacing the `getUser` from `storageService`.
    *   The `handleLogout` function should now call `signOut(auth)`.
*   **Deliverable:** Users can sign up, log in, and log out using Firebase.

---

### Phase 3: Data Migration & Firestore

#### 3.1: Design the Firestore Data Model
*   **Goal:** Structure the data for scalability and efficient queries.
*   **Proposed Structure:**
    *   `users` (collection)
        *   `{userId}` (document)
            *   `name: string`
            *   `email: string`
            *   `currency: string`
    *   `accounts` (collection)
        *   `{accountId}` (document)
            *   `userId: string` (to know who owns it)
            *   `name: string`
            *   `balance: number`
            *   ... (other account fields)
    *   `transactions` (collection)
        *   `{transactionId}` (document)
            *   `userId: string`
            *   `amount: number`
            *   `date: timestamp`
            *   ... (other transaction fields)
*   **Deliverable:** A clear data model is documented here.

#### 3.2: Replace `electron-store` and File System Logic
*   **Goal:** Remove all backend logic from `public/electron.js` and `public/preload.js`.
*   **Action:** All the `ipcMain.handle` functions in `electron.js` need to be reimplemented as direct calls to Firestore from the React app.
*   **Example:** The `add-account` logic will be replaced by a function in a new service file.
    ```javascript
    // src/services/accountService.js
    import { db } from '../firebase';
    import { collection, addDoc, query, where, getDocs } from "firebase/firestore";

    export const addAccount = async (userId, accountData) => {
      await addDoc(collection(db, "accounts"), {
        userId: userId,
        ...accountData
      });
    };

    export const getAccounts = async (userId) => {
        const q = query(collection(db, "accounts"), where("userId", "==", userId));
        const querySnapshot = await getDocs(q);
        const accounts = [];
        querySnapshot.forEach((doc) => {
            accounts.push({ id: doc.id, ...doc.data() });
        });
        return accounts;
    };
    ```
*   **Deliverable:** All data operations use Firestore.

#### 3.3: Refactor Data Services
*   **Action:** Go through `src/services/storageService.js` and other services.
*   **Action:** Create new service files (e.g., `userService.js`, `transactionService.js`, `accountService.js`) that contain the Firestore logic.
*   **Action:** Remove the old `storageService.js` that relies on `window.api`.
*   **Deliverable:** A new set of data services that interact directly with Firebase.

---

### Phase 4: UI & Code Refactoring

#### 4.1: Update Components for Async Operations
*   **Goal:** Adapt the UI to handle the asynchronous nature of fetching data from the cloud.
*   **Action:** In components that fetch data (e.g., `AccountsView.js`, `ConsoleView.js`), use `useEffect` to call the new Firebase service functions.
*   **Action:** Implement loading spinners or skeletons while data is being fetched.
*   **Action:** Implement error handling and display messages to the user if data fetching fails.
*   **Deliverable:** The UI is responsive and provides feedback during data operations.

#### 4.2: Restructure the Project for Scalability
*   **Goal:** Organize the code for better maintainability.
*   **Action:** Review the `src` directory structure.
*   **Proposed Structure:**
    ```
    src/
    ├── api/ (or services/)
    │   ├── auth.js
    │   ├── accounts.js
    │   └── transactions.js
    ├── components/
    │   ├── common/ (reusable components like buttons, modals)
    │   └── ...
    ├── features/
    │   ├── authentication/
    │   └── dashboard/
    ├── hooks/ (custom hooks, e.g., useAuth)
    ├── providers/ (React Context providers)
    ├── App.js
    ├── firebase.js
    └── index.js
    ```
*   **Action:** Move files into the new structure. Update imports accordingly.
*   **Deliverable:** A clean, well-organized project structure.

---

### Phase 5: Deployment & Cleanup

#### 5.1: Configure and Deploy to Firebase Hosting
*   **Action:** Install the Firebase CLI globally: `npm install -g firebase-tools`.
*   **Action:** Log in: `firebase login`.
*   **Action:** Initialize Firebase in the project root: `firebase init`.
    *   Select "Hosting: Configure files for Firebase Hosting and (optionally) set up GitHub Action deploys".
    *   Select the Firebase project created in Phase 1.
    *   Set the public directory to `build`.
    *   Configure as a single-page app (rewrite all URLs to /index.html).
*   **Action:** Build the React app: `npm run build`.
*   **Action:** Deploy to Firebase: `firebase deploy`.
*   **Deliverable:** The application is live on a `*.web.app` URL.

#### 5.2: Remove All Electron-related Code and Dependencies
*   **Action:** Delete the following files/directories:
    *   `public/electron.js`
    *   `public/preload.js`
*   **Action:** Uninstall Electron dependencies:
    *   `npm uninstall electron electron-builder electron-is-dev electron-store concurrently wait-on`
*   **Action:** Clean up `package.json`:
    *   Remove the `main` and `homepage` properties.
    *   Remove the `electron:*` scripts.
    *   Remove the `build` configuration object for `electron-builder`.
*   **Deliverable:** The project is a pure React web application with no remnants of Electron.