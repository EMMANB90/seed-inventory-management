
import express from 'express';
import supabase from '../config/supabase.js';

const router = express.Router();

// GET all stock movements
router.get('/', async (req, res) => {
    try {
        const { data, error } = await supabase
            .from('movements')
            .select('*, items(name, type, unit)')
            .order('move_date', { ascending: false });

        if (error) throw error;

        res.status(200).json({
            success: true,
            count: data.length,
            data
        });

    } catch (error) {
        console.error('Get movements error:', error);

        res.status(500).json({
            success: false,
            message: 'Failed to retrieve stock movements'
        });
    }
});

// POST a stock movement
router.post('/', async (req, res) => {
    try {
        const { item_id, qty, direction } = req.body;

        const itemId = Number(item_id);
        const quantity = Number(qty);

        if (
            item_id === undefined ||
            !Number.isSafeInteger(itemId) ||
            itemId <= 0 ||
            qty === undefined ||
            qty === null ||
            qty === '' ||
            !Number.isFinite(quantity) ||
            quantity <= 0 ||
            !['IN', 'OUT'].includes(direction)
        ) {
            return res.status(400).json({
                success: false,
                message: 'Provide a valid item_id, positive quantity and direction (IN or OUT)'
            });
        }

        const { data, error } = await supabase.rpc(
            'record_stock_movement',
            {
                p_item_id: itemId,
                p_qty: quantity,
                p_direction: direction
            }
        );

        if (error) {
            if (error.code === 'P0002') {
                return res.status(404).json({
                    success: false,
                    message: 'Inventory item not found'
                });
            }

            if (error.code === '22023') {
                return res.status(400).json({
                    success: false,
                    message: error.message
                });
            }

            throw error;
        }

        return res.status(201).json({
            success: true,
            message: 'Stock movement recorded successfully',
            data
        });

    } catch (error) {
        console.error('Stock movement error:', error);

        return res.status(500).json({
            success: false,
            message: 'Failed to record stock movement'
        });
    }
});

export default router;
