const express = require('express');
const cors = require('cors');
const { v4: uuidv4 } = require('uuid');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());
// Serve frontend static files
app.use(express.static('./'));

// In-memory "database"
const SCHOLARSHIPS_SEED = [
    { id: 1, name: "GREAT Scholarship 2026/27 - University of York", country: "🇬🇧 UK", amount: "£10,000 (~1.6M KES)", deadline: "2026-05-11", level: "Master's", fit: "Kenyan citizen, have offer from York by deadline", link: "https://www.york.ac.uk/study/international/fees-funding/great-scholarships/", effort: "medium", competition: "International", isPremium: true },
    { id: 2, name: "Italian Government MAECI Scholarship", country: "🇮🇹 Italy", amount: "Fully Funded (tuition + stipend)", deadline: "2026-03-26", level: "Master's/PhD/Research", fit: "Kenyan, age limits apply (Master's ≤28, PhD ≤30)", link: "https://studyinitaly.esteri.it", effort: "hard", competition: "International", isPremium: true },
    { id: 3, name: "Chinese Government Scholarship - Youth of Excellence", country: "🇨🇳 China", amount: "Fully Funded", deadline: "2026-03-31", level: "Master's", fit: "English-taught programs, open to Kenyans", link: "http://studyinchina.csc.edu.cn/#/login", effort: "hard", competition: "International", isPremium: false },
    { id: 4, name: "University of Brescia STAR Scholarship", country: "🇮🇹 Italy", amount: "Fully Funded (tuition + benefits)", deadline: "2026-03-15", level: "Master's/Undergraduate", fit: "SPECIFICALLY for Kenya, Cuba, Egypt, etc.", link: "https://www.unibs.it/en/international/degree-seeking-students/grants", effort: "medium", competition: "International", isPremium: true },
    { id: 5, name: "AUB Online Master's - Mastercard Foundation", country: "🌍 Online (Lebanon)", amount: "Fully Funded Online Degree", deadline: "2026-05-18", level: "Online", fit: "Refugees & asylum seekers from Africa (Kenya included)", link: "https://www.aub.edu.lb/mcf/Pages/online-graduate-scholarship.aspx", effort: "medium", competition: "International", isPremium: false },
    { id: 6, name: "Durham University International Scholarship", country: "🇬🇧 UK", amount: "£5,000 - £10,000", deadline: "2026-06-30", level: "Undergraduate/Master's", fit: "Any international student, competitive", link: "https://www.durham.ac.uk/study/scholarships/international/", effort: "medium", competition: "International", isPremium: true },
    { id: 7, name: "ICCR Scholarship to Study in India", country: "🇮🇳 India", amount: "Fully Paid", deadline: "2026-07-15", level: "Undergraduate/Master's/PhD", fit: "Open to Kenyan students (portal opens Feb/March)", link: "https://a2ascholarships.iccr.gov.in", effort: "easy", competition: "International", isPremium: false },
    { id: 8, name: "Commonwealth Master's Scholarship (2027 cycle)", country: "🇬🇧 UK", amount: "Full tuition + allowances", deadline: "2026-10-14", level: "Master's", fit: "Low-income Commonwealth countries (Kenya included) - Next cycle", link: "https://cscuk.fcdo.gov.uk/apply/", effort: "hard", competition: "International", isPremium: true },
    { id: 9, name: "Chevening Scholarships Kenya 2027/28", country: "🇬🇧 UK", amount: "Full award (tuition + living)", deadline: "2026-11-05", level: "Master's", fit: "Kenyan leaders, 2+ years work experience", link: "https://www.chevening.org/scholarships/kenya/", effort: "hard", competition: "International", isPremium: true },
    { id: 10, name: "DAAD In-Country/In-Region Scholarship (Kenya)", country: "🇩🇪 Germany/Africa", amount: "Full funding", deadline: "2026-08-20", level: "Master's/PhD", fit: "East African community, specific fields", link: "https://www.daad-kenya.org/en/scholarships/", effort: "medium", competition: "Regional", isPremium: false },
    { id: 11, name: "Japan MEXT Scholarship 2027 (Research)", country: "🇯🇵 Japan", amount: "Fully Funded", deadline: "2026-06-10", level: "Master's/PhD", fit: "Kenyan graduate, research proposal required", link: "https://www.idp.com/japan/mext-scholarship/", effort: "hard", competition: "International", isPremium: true },
    { id: 12, name: "University of Nairobi - VLIR-UOS Scholarship", country: "🇧🇪 Belgium/Kenya", amount: "Partial/Full", deadline: "2026-04-28", level: "Master's", fit: "Joint program - Kenyan students at UoN", link: "https://www.vliruos.be/en/scholarships", effort: "medium", competition: "Regional", isPremium: false }
];

// Generate extra content
for (let i = 13; i <= 18; i++) {
    SCHOLARSHIPS_SEED.push({
        id: i, name: `EduCanada Scholarship ${i - 10} (Kenya)`, country: "🇨🇦 Canada", amount: "$10,000 CAD", deadline: `2026-0${4 + (i % 4)}-${15 + (i % 2)}`, level: i % 2 === 0 ? "Master's" : "PhD", fit: "Kenyan citizen, research collaboration", link: "https://www.educanada.ca/scholarships-bourses/index.aspx", effort: "hard", competition: "International", isPremium: i % 2 === 0
    });
}

// Store paid status. Structure: { [userId]: { [scholarshipId]: true } }
const payments = {};

// Store pending transactions. Structure: { [transactionId]: { userId, scholarshipId, status } }
const transactions = {};

app.get('/api/scholarships', (req, res) => {
    const userId = req.headers['x-user-id'];
    
    // Create a copy to prevent mutation
    const publicScholarships = SCHOLARSHIPS_SEED.map(sch => {
        const hasPaid = payments[userId] && payments[userId][sch.id];
        if (sch.isPremium && !hasPaid) {
            // Strip the link for unpaid premium items
            const { link, ...safeSch } = sch;
            return safeSch;
        }
        return sch;
    });

    res.json(publicScholarships);
});

// Simulate Daraja M-Pesa STK Push
app.post('/api/pay', (req, res) => {
    const { phone, scholarshipId } = req.body;
    const userId = req.headers['x-user-id'];

    if (!userId || !phone || !scholarshipId) {
        return res.status(400).json({ error: "Missing required fields" });
    }

    const transactionId = uuidv4();
    
    // Save pending transaction
    transactions[transactionId] = {
        userId,
        scholarshipId,
        status: 'pending'
    };

    // SIMULATE: Daraja Callback received after 4 seconds
    setTimeout(() => {
        // Mark as paid
        if (!payments[userId]) {
            payments[userId] = {};
        }
        payments[userId][scholarshipId] = true;
        transactions[transactionId].status = 'success';
        console.log(`Payment confirmed for user ${userId}, scholarship ${scholarshipId}`);
    }, 4000);

    // Return immediately just like Daraja would
    res.json({
        success: true,
        message: "STK push sent to your phone. Please enter your PIN.",
        transactionId
    });
});

// Poll payment status
app.get('/api/transactions/:id', (req, res) => {
    const transactionId = req.params.id;
    const tx = transactions[transactionId];

    if (!tx) {
        return res.status(404).json({ error: "Transaction not found" });
    }

    res.json(tx);
});

app.listen(PORT, () => {
    console.log(`God Mode API Server running on port ${PORT}`);
});
