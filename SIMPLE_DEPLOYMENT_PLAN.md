# Simple CI/CD Deployment Plan for Firebase

This document outlines the technical steps to configure a simplified continuous deployment workflow. Any commit to the `main` branch of the GitHub repository will automatically trigger a deployment to the live Firebase production site.

## 1. Prerequisites

Before starting, ensure you have the following:

*   **GitHub Repository Access:** Owner-level permissions for the GitHub repository.
*   **Firebase Project Access:** Owner-level permissions for the single production Firebase project (`serva-aica`).

## 2. Phase 1: Project Setup

### Step 1.1: GitHub Repository

Ensure your project is a GitHub repository and that the primary branch for production is named `main`.

### Step 1.2: Firebase Project

We will use the existing Firebase project, `serva-aica`, for production. Verify that Firebase Hosting is enabled for this project.

### Step 1.3: Firebase Configuration

The `.firebaserc` file in your project's root directory should be configured to point to the single production project. It should look like this:

```json
{
  "projects": {
    "default": "serva-aica"
  }
}
```
If your file does not match this, please update it.

## 3. Phase 2: Authentication

### Step 2.1: Get Firebase CI Token

To allow GitHub Actions to deploy to Firebase on your behalf, you need to generate a CI token. Run the following command in your local terminal:

```bash
firebase login:ci
```

This will open a browser window for you to log in. After authenticating, a new token will be displayed in your terminal. Copy this token.

### Step 2.2: Configure GitHub Secrets

1.  Navigate to your GitHub repository.
2.  Go to **Settings** > **Secrets and variables** > **Actions**.
3.  Click **New repository secret**.
4.  For the **Name**, enter `FIREBASE_TOKEN`.
5.  In the **Value** field, paste the CI token you generated in the previous step.
6.  Click **Add secret**.

## 4. Phase 3: GitHub Actions Workflow

### Step 3.1: Create Workflow Directory

In the root of your project, create a new directory structure: `.github/workflows`.

### Step 3.2: Create the Deployment Workflow File

Inside the `.github/workflows` directory, create a new file named `deploy.yml` and add the following content:

```yaml
# GitHub Actions Workflow for Continuous Deployment to Firebase

name: Deploy to Firebase Production

# Trigger the workflow on every push to the main branch
on:
  push:
    branches:
      - main

jobs:
  build_and_deploy:
    runs-on: ubuntu-latest

    steps:
      # Step 1: Check out the repository's code
      - name: Checkout code
        uses: actions/checkout@v3

      # Step 2: Install project dependencies
      - name: Install dependencies
        run: npm ci

      # Step 3: Run tests as a quality gate
      - name: Run tests
        run: npm test

      # Step 4: Deploy to Firebase Hosting if tests pass
      - name: Deploy to Firebase
        uses: FirebaseExtended/action-hosting-deploy@v0
        with:
          repoToken: '${{ secrets.GITHUB_TOKEN }}'
          firebaseServiceAccount: '${{ secrets.FIREBASE_TOKEN }}'
          channelId: live
          projectId: serva-aica
```

## 5. Phase 4: Testing the Workflow

To test the new CI/CD pipeline:

1.  Make a small, non-breaking change to your application (e.g., update a text label).
2.  Commit the change to your local repository.
3.  Push the commit to the `main` branch on GitHub:
    ```bash
    git push origin main
    ```
4.  Go to the **Actions** tab in your GitHub repository to monitor the workflow's progress. If all steps succeed, your changes will be live on the production site.
