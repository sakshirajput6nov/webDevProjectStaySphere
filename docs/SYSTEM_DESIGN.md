# StaySphere System Architecture Blueprint (Day 1)

## 1. System Topology
- **Client Tier**: Single Page Application built with React 18, Vite, and Tailwind CSS.
- **Application Tier**: RESTful API service running on Node.js and Express.js (Port 5001).
- **Data Tier**: MongoDB document database modeled via Mongoose ODM (Port 27017).

## 2. Bed-Level Granularity vs Generic Room Models
Unlike generic rental platforms that track whole apartments, student housing operates on individual bed occupancy (Single, Double, Triple sharing). StaySphere explicitly models every bed (`Bed A`, `Bed B`, `Bed C`) under rooms to prevent double-booking conflicts and allow transparent vacancy inspection.
