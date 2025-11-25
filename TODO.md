# Task: Implement CRUD for Incident Types Directory

## Steps:

1. Update index.html:
   - Add "Add New Incident Type" button in the Incident Types section.
   - Add Edit and Delete buttons for each row in the Incident Types table.
   - Add a modal dialog for adding/editing incident types (ID and Name fields).

2. Update app.js:
   - Add event listeners for "Add New", "Edit", and "Delete" buttons in Incident Types.
   - Implement openIncidentTypeModal(id) to open the modal for editing or adding.
   - Implement saveIncidentType() to validate and save changes to INCIDENT_TYPES, update localStorage.
   - Implement deleteIncidentType(id) to remove an incident type with confirmation.
   - Update renderIncidentTypesTable() to include buttons.
   - Ensure UI is updated after any changes.

3. Test the Incident Types CRUD functionality:
   - Adding new incident types.
   - Editing existing incident types.
   - Deleting incident types.
   - Confirming persistence after refresh.

4. Extend similar CRUD UI and logic for other directories (statuses, priorities, support lines).

## Notes:
- Follow UI/UX patterns similar to existing modals for incidents and clients.
- Use the generateId() for new entries.
- Ensure no duplicate IDs in INCIDENT_TYPES.
- Validate that required fields (like name) are not empty.
