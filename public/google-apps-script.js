/**
 * IEEE Qassim Board - 2-Way Google Sheets Sync Script
 * 
 * Instructions:
 * 1. Open your Google Sheet.
 * 2. Click "Extensions" > "Apps Script".
 * 3. Delete any code in the editor, copy and paste this entire code.
 * 4. Replace WEB_APP_URL with your website's API endpoint:
 *    "https://ieeequ.web.app/api/sheets-sync"
 * 5. Click Save (Disk Icon) and click "Run > setupTrigger" once to activate live editing sync!
 */

const WEB_APP_URL = "https://ieeequ.web.app/api/sheets-sync";
const SECRET_KEY = "ieee-sheets-secret-2026";

// Map sheet tab names to Firestore collection names
const TAB_MAP = {
  "المشاريع": "projects",
  "المهام والتسليمات": "projectTasks",
  "تسليمات الأقسام": "handoffs",
  "الأعضاء والأقسام": "users",
  "الأهداف": "goals",
  "الأفكار": "ideas",
  "التشييك الأسبوعي": "checkins",
  "الموارد": "documents"
};

/**
 * Triggered automatically whenever a user edits a cell in Google Sheets
 */
function onEdit(e) {
  if (!e || !e.range) return;

  const sheet = e.range.getSheet();
  const sheetName = sheet.getName();
  const collectionName = TAB_MAP[sheetName];

  if (!collectionName) return; // Skip if tab is not mapped

  const rowIndex = e.range.getRow();
  if (rowIndex <= 1) return; // Skip header row

  const headers = sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0];
  const rowValues = sheet.getRange(rowIndex, 1, 1, sheet.getLastColumn()).getValues()[0];

  const rowData = {};
  headers.forEach((header, i) => {
    if (header) {
      rowData[header] = rowValues[i];
    }
  });

  if (!rowData.id) {
    // Generate an ID if new row was typed
    rowData.id = "sheet_" + Date.now();
    sheet.getRange(rowIndex, 1).setValue(rowData.id);
  }

  // Send update to IEEE Web App
  const payload = {
    action: "UPDATE",
    collectionName: collectionName,
    id: rowData.id,
    data: rowData,
    secretKey: SECRET_KEY
  };

  const options = {
    method: "post",
    contentType: "application/json",
    payload: JSON.stringify(payload),
    muteHttpExceptions: true
  };

  try {
    UrlFetchApp.fetch(WEB_APP_URL, options);
  } catch (err) {
    Logger.log("Sync Error: " + err.toString());
  }
}

/**
 * Run this function once from Apps Script editor to setup the installable onEdit trigger
 */
function setupTrigger() {
  const triggers = ScriptApp.getProjectTriggers();
  triggers.forEach(t => ScriptApp.deleteTrigger(t));

  ScriptApp.newTrigger("onEdit")
    .forSpreadsheet(SpreadsheetApp.getActiveSpreadsheet())
    .onEdit()
    .create();

  Logger.log("Trigger successfully created!");
}

/**
 * Function to pull all data from the IEEE Web App and populate the Google Sheet tabs automatically
 */
function syncAllFromWebApp() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();

  Object.keys(TAB_MAP).forEach(sheetName => {
    const collectionName = TAB_MAP[sheetName];
    let sheet = ss.getSheetByName(sheetName);
    if (!sheet) {
      sheet = ss.insertSheet(sheetName);
    }

    const payload = {
      action: "GET_ALL",
      collectionName: collectionName,
      secretKey: SECRET_KEY
    };

    const options = {
      method: "post",
      contentType: "application/json",
      payload: JSON.stringify(payload),
      muteHttpExceptions: true
    };

    try {
      const response = UrlFetchApp.fetch(WEB_APP_URL, options);
      const json = JSON.parse(response.getContentText());

      if (json.success && json.items && json.items.length > 0) {
        sheet.clear();
        
        // Extract headers
        const keys = Object.keys(json.items[0]);
        sheet.appendRow(keys);

        // Format headers row
        sheet.getRange(1, 1, 1, keys.length).setFontWeight("bold").setBackground("#F1F5F9");

        // Add rows
        json.items.forEach(item => {
          const row = keys.map(k => {
            const val = item[k];
            if (typeof val === "object") return JSON.stringify(val);
            return val !== undefined && val !== null ? val : "";
          });
          sheet.appendRow(row);
        });
      }
    } catch (err) {
      Logger.log("Failed to sync " + sheetName + ": " + err.toString());
    }
  });
}
