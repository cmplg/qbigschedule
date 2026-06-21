# Security Specifications for QBig - XXI Schedule Tracker

This document describes the security model, invariants, and policies governing the Firestore database for the schedule tracker app.

## Data Invariants
1. **Schedules**: Located at `/schedules/{weekId}`, where `weekId` represents the Monday date string (e.g., `2026-06-15`).
2. **Access Control**: Currently, the system uses client-side partition and admin password (`xxi2121`) checks. Since a full user sign-in workflow with accounts is not required for the simple staff view, any client is allowed to read and update rosters.

## Dirty Dozen Payloads & Test Configurations
Since the app employs passcode-based protection rather than OAuth profiles for staff ease-of-use, standard read and write rules are allowed for `/schedules/{weekId}` and other resources are blocked.
