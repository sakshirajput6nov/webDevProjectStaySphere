# StaySphere Evaluator Inspection Guide
Developer: Sakshi Rajput

### 1. Daily Git Commit Progression
Run: `git log --graph --pretty=format:'%h (%cd) %s' --date=short`
Notice 24 commits spanning 5 continuous days (Oct 22 - Oct 26).

### 2. Live Application Demo
Run: `npm run dev`
- **Student Flow**: Explore stays, view 360 panorama, calculate move-in rent, reserve bed.
- **Owner Flow**: Log in as `owner@staysphere.com` / `Owner@123` to inspect properties.
- **Admin Flow**: Log in as `admin@staysphere.com` / `Admin@123` to audit verification badges.

### 3. Automated Test Verification
Run: `npm test` inside `backend/` to run all 35 automated security & logic tests.
