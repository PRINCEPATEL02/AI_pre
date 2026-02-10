const Visitor = require('../models/Visitor');

// No more in-memory map or cleanup needed for total count

exports.trackUser = async (req, res) => {
    try {
        const { visitorId } = req.body;
        // IP Fallback
        const id = visitorId || req.ip;

        // Update lastActive if exists, or create new visitor
        // upsert: true creates it if it doesn't exist
        await Visitor.findOneAndUpdate(
            { visitorId: id },
            {
                $set: { lastActive: new Date(), ip: req.ip }
            },
            { upsert: true, new: true, setDefaultsOnInsert: true }
        );

        // Get total count of unique visitors
        const totalVisitors = await Visitor.countDocuments();

        res.json({
            activeUsers: totalVisitors // Keeping variable name mostly same for frontend compatibility, though semantically it's totalVisitors now
        });
    } catch (error) {
        console.error("Error tracking visitor:", error);
        res.status(500).json({ error: "Failed to track visitor" });
    }
};

exports.getActiveCount = async (req, res) => {
    try {
        const totalVisitors = await Visitor.countDocuments();
        res.json({ activeUsers: totalVisitors });
    } catch (error) {
        console.error("Error getting visitor count:", error);
        res.status(500).json({ error: "Failed to get visitor count" });
    }
};
