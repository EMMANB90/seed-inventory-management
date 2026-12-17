
import express from 'express';
import supabase from '../config/supabase.js';

const router = express.Router();

// GET all inventory items
router.get('/', async (req, res) => {
    try {
        const { data, error } = await supabase
            .from('items')
            .select('*')
            .order('name', { ascending: true });

        if (error) {
            throw error;
        }

        res.status(200).json({
            success: true,
            count: data.length,
            data: data
        });

    } catch (error) {
        console.error('Get items error:', error.message);

        res.status(500).json({
            success: false,
            message: 'Failed to retrieve inventory items'
        });
    }
});


// POST: Create a new inventory item
router.post('/', async (req, res) => {
    try {
        const { name, type, unit, stock, reorder_level } = req.body;

        // Validate required text fields
        if (
            typeof name !== 'string' || !name.trim() ||
            typeof type !== 'string' || !type.trim() ||
            typeof unit !== 'string' || !unit.trim()
        ) {
            return res.status(400).json({
                success: false,
                message: 'Name, type and unit are required'
            });
        }

        // Validate numerical fields
        const initialStock = Number(stock);
        const reorderLevel = Number(reorder_level);

        if (
            stock === undefined || stock === null || stock === '' ||
            reorder_level === undefined || reorder_level === null ||
            reorder_level === ''
        ) {
            return res.status(400).json({
                success: false,
                message: 'Stock and reorder level are required'
            });
        }

        if (
            !Number.isFinite(initialStock) ||
            !Number.isFinite(reorderLevel) ||
            initialStock < 0 ||
            reorderLevel < 0
        ) {
            return res.status(400).json({
                success: false,
                message: 'Stock and reorder level must be valid non-negative numbers'
            });
        }

        // Validate product type
        const normalizedType = type.trim();

        if (!['Seed', 'Fertilizer'].includes(normalizedType)) {
            return res.status(400).json({
                success: false,
                message: 'Type must be Seed or Fertilizer'
            });
        }

        // Insert into Supabase
        const { data, error } = await supabase
            .from('items')
            .insert([{
                name: name.trim(),
                type: normalizedType,
                unit: unit.trim(),
                stock: initialStock,
                reorder_level: reorderLevel
            }])
            .select()
            .single();

        if (error) throw error;

        return res.status(201).json({
            success: true,
            message: 'Inventory item created successfully',
            data
        });

    } catch (error) {
        console.error('Create item error:', error);

        return res.status(500).json({
            success: false,
            message: 'Failed to create inventory item'
        });
    }
});

router.get('/analytics/low-stock', async (req, res) => {
    try {
        const { data, error } = await supabase
            .from('low_stock_items')
            .select('*');

        if (error) throw error;

        res.status(200).json({
            success: true,
            count: data.length,
            data
        });

    } catch (error) {
        console.error('Low stock error:', error);

        res.status(500).json({
            success: false,
            message: 'Failed to retrieve low-stock items'
        });
    }
});


export default router;
