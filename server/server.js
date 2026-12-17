
import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import supabase from './config/supabase.js';
import itemsRouter from './routes/items.js';
import movementsRouter from './routes/movements.js';

dotenv.config();

const app = express();

app.use(cors({
    origin: 'http://localhost:5173'
}));

app.use(express.json());

// Test route
app.get('/', (req, res) => {
    res.json({
        message: 'Seed and Fertilizer Inventory API is running'
    });
});

// Test Supabase connection
app.get('/api/health', async (req, res) => {
    try {
        const { data, error } = await supabase
            .from('items')
            .select('id')
            .limit(1);

        if (error) throw error;

        res.json({
            status: 'success',
            message: 'Backend connected to Supabase',
            database: 'Connected'
        });

    } catch (error) {
        res.status(500).json({
            status: 'error',
            message: error.message
        });
    }
});

const PORT = process.env.PORT || 5000;
app.use('/api/items', itemsRouter);
app.use('/api/movements', movementsRouter);
app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
});
