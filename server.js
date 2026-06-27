const express = require('express');
const cors = require('cors');
const jwt = require('jsonwebtoken');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 5000;

// Security Keys
const SECRET_KEY = process.env.JWT_SECRET || "logicsilicon_super_secret_key_2026";

// Your Google Apps Script Web App URL
const GOOGLE_SCRIPT_URL = process.env.GOOGLE_SCRIPT_URL || "https://script.google.com/macros/s/AKfycbzH1O7uFf7KLOTwNoAWyUReCYhiD1dftrUQ-BMok70w2Ry25wD17-oiw0LzyYFTIK4ePQ/exec";

// Increase limit to handle Base64 PDF uploads passing through
app.use(express.json({ limit: '50mb' }));
app.use(cors({ origin: '*', methods: ['GET', 'POST'] }));

// --- HELPER: FORWARD TO GOOGLE SHEETS ---
async function forwardToGoogle(payload) {
    try {
        // We send it as text/plain to prevent Google Apps Script CORS preflight issues
        const response = await fetch(GOOGLE_SCRIPT_URL, {
            method: 'POST',
            headers: { 'Content-Type': 'text/plain' }, 
            body: JSON.stringify(payload)
        });
        
        // Return the JSON response from your Apps Script
        return await response.json();
    } catch (error) {
        console.error("Failed to communicate with Google Sheets:", error);
        throw new Error("Database communication error");
    }
}

// --- 1. SECURE LOGIN ROUTE ---
app.post('/login', async (req, res) => {
    try {
        // Ask Google Sheets to verify the login
        const gasResponse = await forwardToGoogle({ ...req.body, action: 'login' });

        if (gasResponse.status === 'success') {
            // Generate a secure token on Render so the frontend can prove it is logged in later
            const token = jwt.sign({ email: req.body.email, role: gasResponse.role }, SECRET_KEY, { expiresIn: '8h' });
            
            res.json({
                status: "success",
                role: gasResponse.role,
                batch: gasResponse.batch,
                token: token
            });
        } else {
            // Forward the error message from Apps Script
            res.status(401).json(gasResponse);
        }
    } catch (error) {
        res.status(500).json({ status: "error", message: "Internal server error during login." });
    }
});

// --- 2. MAIN LMS GATEWAY ---
app.post('/api/lms', async (req, res) => {
    // OPTIONAL: Verify the frontend sent a valid Render JWT token before talking to Google Sheets
    // Uncomment this block to strictly lock down your API
    /*
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
        return res.status(403).json({ status: "error", message: "Access Denied: Missing Token" });
    }
    try {
        jwt.verify(authHeader.split(' ')[1], SECRET_KEY);
    } catch (err) {
        return res.status(401).json({ status: "error", message: "Invalid or expired token. Please log in again." });
    }
    */

    try {
        // Forward the exact request to your existing Apps Script logic
        const gasResponse = await forwardToGoogle(req.body);
        
        // Send the Apps Script response directly back to the frontend
        res.json(gasResponse);
    } catch (error) {
        res.status(500).json({ status: "error", message: "Failed to process request." });
    }
});

app.listen(PORT, () => {
    console.log(`🚀 LogicSilicon Proxy Backend running on port ${PORT}`);
});