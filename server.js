const express = require('express');
const fs = require('fs').promises;
const path = require('path');
const cors = require('cors');

const app = express();
const PORT = 3000;
const RESPONSES_FILE = path.join(__dirname, 'responses.json');

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static('.'));

// Load responses from file
async function loadResponses() {
    try {
        const data = await fs.readFile(RESPONSES_FILE, 'utf8');
        return JSON.parse(data);
    } catch (error) {
        console.error('Error loading responses:', error);
        return {
            responses: ["Put the warm up up awaaaaay!", "Do your Math Big idea!", "Check your answer!", "Homework up exact page!", "Good job; Good job."]
        };
    }
}

// Save responses to file
async function saveResponses(data) {
    try {
        await fs.writeFile(RESPONSES_FILE, JSON.stringify(data, null, 2));
        return true;
    } catch (error) {
        console.error('Error saving responses:', error);
        return false;
    }
}

// API Routes
app.get('/api/responses', async (req, res) => {
    const responses = await loadResponses();
    res.json(responses);
});

app.post('/api/responses', async (req, res) => {
    const success = await saveResponses(req.body);
    if (success) {
        res.json({ success: true });
    } else {
        res.status(500).json({ success: false, error: 'Failed to save responses' });
    }
});

// Serve the main page
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'index.html'));
});

app.listen(PORT, () => {
    console.log(`chinGPT server running at http://localhost:${PORT}`);
});