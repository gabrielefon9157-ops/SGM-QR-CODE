const { google } = require('googleapis');

module.exports = async (req, res) => {
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Method not allowed' });
    return;
  }

  const { rating, comment, name, email } = req.body || {};

  if (!rating || !comment || !name || !email) {
    res.status(400).json({ error: 'Missing required fields' });
    return;
  }

  const serviceAccountEmail = process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL;
  const privateKey = (process.env.GOOGLE_PRIVATE_KEY || '').replace(/\\n/g, '\n');
  const spreadsheetId = process.env.GOOGLE_SHEET_ID;
  const range = process.env.GOOGLE_SHEET_RANGE || 'Risposte!A:E';

  if (!serviceAccountEmail || !privateKey || !spreadsheetId) {
    console.error('[submit-feedback] Missing Google Sheets environment variables');
    res.status(500).json({ error: 'Backend not configured' });
    return;
  }

  try {
    const auth = new google.auth.JWT(
      serviceAccountEmail,
      undefined,
      privateKey,
      ['https://www.googleapis.com/auth/spreadsheets']
    );

    const sheets = google.sheets({ version: 'v4', auth });

    await sheets.spreadsheets.values.append({
      spreadsheetId,
      range,
      valueInputOption: 'USER_ENTERED',
      requestBody: {
        values: [[
          new Date().toISOString(),
          rating,
          comment,
          name,
          email
        ]]
      }
    });

    res.status(200).json({ ok: true });
  } catch (err) {
    console.error('[submit-feedback] Sheets append error:', err.message);
    res.status(500).json({ error: 'Failed to save submission' });
  }
};
