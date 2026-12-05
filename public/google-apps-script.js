/* exported onEdit, setupTrigger, syncAllFromWebApp */
/**
 * IEEE Qassim Board - Direct Firestore 2-Way Google Sheets Sync Script
 * 
 * Instructions:
 * 1. Open your Google Sheet.
 * 2. Click "Extensions" > "Apps Script".
 * 3. Delete any code in the editor, copy and paste this entire code.
 * 4. Click Save (Disk Icon).
 * 5. Run "syncAllFromWebApp" to pull data from IEEE Board to Sheets.
 * 6. Run "setupTrigger" once to activate live editing sync!
 */

const PROJECT_ID = "ieee-managment-q";
const API_KEY = "AIzaSyCDeqFvgXIECnDZAYuHx8EhzuSveEN8AL4";
const BASE_URL = "https://firestore.googleapis.com/v1/projects/" + PROJECT_ID + "/databases/(default)/documents";

// Map sheet tab names to Firestore collection names
const TAB_MAP = {
  "المشاريع": "projects",
  "المهام والتسليمات": "projectTasks",
  "المهام": "tasks",
  "تسليمات الأقسام": "projectHandoffs",
  "الأعضاء والأقسام": "users",
  "الأهداف": "goals",
  "الأفكار": "ideas",
  "التشييك الأسبوعي": "checkins",
  "الموارد": "documents"
};

/**
 * Helper to parse Firestore REST API Document format into flat JS Object
 */
function parseFirestoreDoc(doc) {
  var id = doc.name.split("/").pop();
  var result = { id: id };
  if (doc.fields) {
    Object.keys(doc.fields).forEach(function(key) {
      var valObj = doc.fields[key];
      if (valObj.stringValue !== undefined) result[key] = valObj.stringValue;
      else if (valObj.integerValue !== undefined) result[key] = Number(valObj.integerValue);
      else if (valObj.doubleValue !== undefined) result[key] = Number(valObj.doubleValue);
      else if (valObj.booleanValue !== undefined) result[key] = valObj.booleanValue;
      else if (valObj.arrayValue !== undefined) {
        var arr = (valObj.arrayValue.values || []).map(function(item) {
          return item.stringValue || item.integerValue || item.doubleValue || JSON.stringify(item);
        });
        result[key] = arr.join(", ");
      } else if (valObj.mapValue !== undefined) {
        result[key] = JSON.stringify(valObj.mapValue);
      } else {
        result[key] = JSON.stringify(valObj);
      }
    });
  }
  return result;
}

/**
 * Helper to encode JS Object into Firestore REST API fields format
 */
function encodeFirestoreFields(data) {
  var fields = {};
  Object.keys(data).forEach(function(key) {
    if (key === 'id') return;
    var val = data[key];
    if (typeof val === 'boolean') {
      fields[key] = { booleanValue: val };
    } else if (typeof val === 'number') {
      fields[key] = { doubleValue: val };
    } else if (typeof val === 'object' && val !== null) {
      fields[key] = { stringValue: JSON.stringify(val) };
    } else {
      fields[key] = { stringValue: String(val !== undefined && val !== null ? val : '') };
    }
  });
  return { fields: fields };
}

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
    rowData.id = "sheet_" + Date.now();
    sheet.getRange(rowIndex, 1).setValue(rowData.id);
  }

  // Send update directly to Firestore REST API
  const url = BASE_URL + "/" + collectionName + "/" + rowData.id + "?key=" + API_KEY;
  const payload = encodeFirestoreFields(rowData);

  const options = {
    method: "patch",
    contentType: "application/json",
    payload: JSON.stringify(payload),
    muteHttpExceptions: true
  };

  try {
    UrlFetchApp.fetch(url, options);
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
 * Function to pull all data directly from Firestore and populate the Google Sheet tabs automatically
 */
function syncAllFromWebApp() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();

  Object.keys(TAB_MAP).forEach(sheetName => {
    const collectionName = TAB_MAP[sheetName];
    let sheet = ss.getSheetByName(sheetName);
    if (!sheet) {
      sheet = ss.insertSheet(sheetName);
    }

    const url = BASE_URL + "/" + collectionName + "?key=" + API_KEY + "&pageSize=300";

    const options = {
      method: "get",
      contentType: "application/json",
      muteHttpExceptions: true
    };

    try {
      const response = UrlFetchApp.fetch(url, options);
      const json = JSON.parse(response.getContentText());

      if (json.documents && json.documents.length > 0) {
        const items = json.documents.map(parseFirestoreDoc);
        sheet.clear();
        
        // Extract headers
        const allKeys = new Set();
        items.forEach(item => Object.keys(item).forEach(k => allKeys.add(k)));
        const keys = Array.from(allKeys);
        
        sheet.appendRow(keys);

        // Format headers row
        sheet.getRange(1, 1, 1, keys.length).setFontWeight("bold").setBackground("#F1F5F9");

        // Add rows
        items.forEach(item => {
          const row = keys.map(k => {
            const val = item[k];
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
