function doGet(e) {
  const action = e.parameter.action;
  
  if (action === 'getSummary') {
    return getSummary();
  } else if (action === 'getEntries') {
    return getEntries(e);
  } else if (action === 'getSettings') {
    return getSettings();
  }
  
  return ContentService.createTextOutput(JSON.stringify({status: 'error', message: 'Invalid action'})).setMimeType(ContentService.MimeType.JSON);
}

function doPost(e) {
  try {
    const data = JSON.parse(e.postData.contents);
    const action = data.action;
    
    // Simple secret key validation (in a real app, use better auth, but per requirements: "Validate secret key")
    // The key should be sent in the payload.
    // For this simple example, we'll check a tough-to-guess key hardcoded or in validated properties.
    // User asked for "Single Admin Login (hardcoded email & password)" on frontend, and "Validate secret key" on backend.
    // We will assume the frontend sends a `secretKey` that matches a script property or hardcoded value.
    const CORRECT_SECRET_KEY = "COLLEGE_FINE_SYSTEM_SECURE_KEY"; // Change this if needed
    
    if (data.secretKey !== CORRECT_SECRET_KEY) {
      return responseJSON({status: 'error', message: 'Unauthorized: Invalid Secret Key'});
    }

    if (action === 'addEntry') {
      return addEntry(data);
    }
    
    return responseJSON({status: 'error', message: 'Invalid action'});
    
  } catch (error) {
    return responseJSON({status: 'error', message: error.toString()});
  }
}

function responseJSON(data) {
  return ContentService.createTextOutput(JSON.stringify(data)).setMimeType(ContentService.MimeType.JSON);
}

function getSettings() {
  const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName('settings');
  if (!sheet) return responseJSON({status: 'error', message: 'Settings sheet not found'});
  
  // Assuming Fine Amount is in B1 or similar. Let's say Row 2, Col 1 (A2) has the label, B2 has value? 
  // User said: Sheet 2: settings, Column: Fine Amount. 
  // Let's assume Row 1 Header "Fine Amount", Row 2 Value.
  const fineAmount = sheet.getRange(2, 1).getValue();
  return responseJSON({status: 'success', fineAmount: fineAmount});
}

function addEntry(data) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = ss.getSheetByName('late_entries');
  const settingsSheet = ss.getSheetByName('settings');
  
  if (!sheet || !settingsSheet) return responseJSON({status: 'error', message: 'Sheets not found'});
  
  const rollNo = data.rollNo;
  const dateStr = data.date; // Expecting YYYY-MM-DD
  
  // Check for duplicate Roll + Date
  const entries = sheet.getDataRange().getValues();
  // Skip header (row 1)
  for (let i = 1; i < entries.length; i++) {
    const row = entries[i];
    // Columns: ID | Roll No | Name | Department | Year | Date | Fee | Timestamp
    // Index:   0  | 1       | 2    | 3          | 4    | 5    | 6   | 7
    // Date in sheet might be object or string. We should normalize.
    const rowRoll = String(row[1]);
    const rowDate = formatDate(new Date(row[5])); // Helper to format date consistent
    
    if (rowRoll === String(rollNo) && rowDate === dateStr) {
      return responseJSON({status: 'error', message: 'Duplicate entry: Student already fined for this date.'});
    }
  }
  
  // Fetch latest fine amount
  const fineAmount = settingsSheet.getRange(2, 1).getValue();
  
  const newId = Utilities.getUuid();
  const timestamp = new Date();
  
  sheet.appendRow([
    newId,
    data.rollNo,
    data.name,
    data.department,
    data.year,
    data.date, 
    fineAmount,
    timestamp
  ]);
  
  return responseJSON({status: 'success', message: 'Entry added successfully'});
}

function getSummary() {
  const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName('late_entries');
  if (!sheet) return responseJSON({status: 'error', message: 'Sheet not found'});
  
  const data = sheet.getDataRange().getValues();
  // Remove header
  const rows = data.slice(1);
  
  const today = formatDate(new Date());
  const currentMonth = new Date().getMonth();
  const currentYear = new Date().getFullYear();
  
  let todayCollection = 0;
  let monthlyCollection = 0;
  let studentsToday = 0;
  
  rows.forEach(row => {
    // Col 5 is Date, Col 6 is Fee
    const dateVal = new Date(row[5]);
    const fee = Number(row[6]) || 0;
    
    // Check Today
    if (formatDate(dateVal) === today) {
      todayCollection += fee;
      studentsToday++;
    }
    
    // Check Month
    if (dateVal.getMonth() === currentMonth && dateVal.getFullYear() === currentYear) {
      monthlyCollection += fee;
    }
  });
  
  return responseJSON({
    status: 'success',
    todayTotal: todayCollection,
    monthlyTotal: monthlyCollection,
    studentsToday: studentsToday
  });
}

function getEntries(e) {
  const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName('late_entries');
  if (!sheet) return responseJSON({status: 'error', message: 'Sheet not found'});
  
  const data = sheet.getDataRange().getValues();
  const headers = data[0];
  const rows = data.slice(1);
  
  // Transform to array of objects
  const entries = rows.map(row => {
    return {
      id: row[0],
      rollNo: row[1],
      name: row[2],
      department: row[3],
      year: row[4],
      date: formatDate(new Date(row[5])),
      fee: row[6],
      timestamp: row[7]
    };
  });
  
  // Reverse to show newest first
  return responseJSON({status: 'success', data: entries.reverse()});
}

function formatDate(date) {
  // Returns YYYY-MM-DD
  const d = new Date(date);
  let month = '' + (d.getMonth() + 1);
  let day = '' + d.getDate();
  const year = d.getFullYear();

  if (month.length < 2) month = '0' + month;
  if (day.length < 2) day = '0' + day;

  return [year, month, day].join('-');
}
