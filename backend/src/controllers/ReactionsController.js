import pool from '../config/database.js';

export const toggleReaction = async (req, res) => {
  try {
    const userId = req.userId;
    
    if (!userId) {
      return res.status(401).json({ 
        success: false, 
        error: { message: 'Não autenticado' } 
      });
    }

    const { targetType, targetId, reactionType } = req.body;

    if (!targetType || !targetId || !reactionType) {
      return res.status(400).json({ 
        success: false, 
        error: { message: 'targetType, targetId e reactionType são obrigatórios' } 
      });
    }

    if (!['post', 'comment'].includes(targetType)) {
      return res.status(400).json({ 
        success: false, 
        error: { message: 'targetType deve ser "post" ou "comment"' } 
      });
    }

    if (!['like', 'dislike'].includes(reactionType)) {
      return res.status(400).json({ 
        success: false, 
        error: { message: 'reactionType deve ser "like" ou "dislike"' } 
      });
    }

    // Try to find existing active reaction (handle INT/STRING for targetId)
    const searchTargetId = isNaN(targetId) ? targetId : parseInt(targetId);
    
    let [existing] = await pool.query(`
      SELECT * FROM reactions 
      WHERE userid = ? AND targettype = ? AND targetid = ? AND isactive = ?
    `, [userId, targetType, searchTargetId, true]);

    // If not found and numeric, try as string
    if (existing.length === 0 && !isNaN(targetId)) {
      [existing] = await pool.query(`
        SELECT * FROM reactions 
        WHERE userid = ? AND targettype = ? AND targetid = ? AND isactive = ?
      `, [userId, targetType, String(targetId), true]);
    }

    // If not found as active, check for inactive
    if (existing.length === 0) {
      let [inactive] = await pool.query(`
        SELECT * FROM reactions 
        WHERE userid = ? AND targettype = ? AND targetid = ? AND isactive = ?
      `, [userId, targetType, searchTargetId, false]);

      if (inactive.length === 0 && !isNaN(targetId)) {
        [inactive] = await pool.query(`
          SELECT * FROM reactions 
          WHERE userid = ? AND targettype = ? AND targetid = ? AND isactive = ?
        `, [userId, targetType, String(targetId), false]);
      }

      if (inactive.length > 0) {
        // Reactivate
        await pool.query(`
          UPDATE reactions 
          SET isactive = ?, reactiontype = ?, updatedat = NOW() 
          WHERE id = ?
        `, [true, reactionType, inactive[0].id]);

        return res.json({ 
          success: true, 
          action: 'reactivated', 
          reactionId: inactive[0].id, 
          reactionType 
        });
      }
    }

    if (existing.length > 0) {
      const existingReaction = existing[0];
      
      if (existingReaction.reactiontype === reactionType) {
        // Remove reaction
        await pool.query(`
          UPDATE reactions 
          SET isactive = ?, updatedat = NOW() 
          WHERE id = ?
        `, [false, existingReaction.id]);

        return res.json({ 
          success: true, 
          action: 'removed', 
          reactionId: existingReaction.id 
        });
      } else {
        // Change reaction type
        await pool.query(`
          UPDATE reactions 
          SET reactiontype = ?, updatedat = NOW() 
          WHERE id = ?
        `, [reactionType, existingReaction.id]);

        return res.json({ 
          success: true, 
          action: 'changed', 
          reactionId: existingReaction.id, 
          reactionType 
        });
      }
    }

    // Create new reaction
    const insertTargetId = String(targetId);
    const [result] = await pool.query(`
      INSERT INTO reactions (userid, targettype, targetid, reactiontype, isactive, createdat)
      VALUES (?, ?, ?, ?, ?, NOW())
      RETURNING id
    `, [userId, targetType, insertTargetId, reactionType, true]);

    return res.status(201).json({ 
      success: true, 
      action: 'created', 
      reactionId: result.insertId || (result.length > 0 ? result[0].id : null), 
      reactionType 
    });
  } catch (error) {
    console.error('Error toggling reaction:', error);
    
    // Handle duplicate entry error
    if (error.code === 'ER_DUP_ENTRY') {
      // Try to find and update existing reaction
      const { targetType, targetId, reactionType } = req.body;
      const searchTargetId = isNaN(targetId) ? targetId : parseInt(targetId);
      
      let [existing] = await pool.query(`
        SELECT * FROM reactions 
        WHERE userid = ? AND targettype = ? AND targetid IN (?, ?) AND isactive = ?
      `, [req.userId, targetType, searchTargetId, String(targetId), true]);

      if (existing.length > 0) {
        await pool.query(`
          UPDATE reactions 
          SET reactiontype = ?, updatedat = NOW() 
          WHERE id = ?
        `, [reactionType, existing[0].id]);

        return res.json({ 
          success: true, 
          action: 'updated', 
          reactionId: existing[0].id, 
          reactionType 
        });
      }
    }

    res.status(500).json({ 
      success: false, 
      error: { message: 'Erro ao processar reação' } 
    });
  }
};

export const getPostReactions = async (req, res) => {
  try {
    const { postId } = req.params;
    const userId = req.userId || null;

    const searchPostId = isNaN(postId) ? postId : parseInt(postId);
    
    let [reactions] = await pool.query(`
      SELECT * FROM reactions 
      WHERE targettype = ? AND targetid = ? AND isactive = ?
    `, ['post', searchPostId, true]);

    if (reactions.length === 0 && !isNaN(postId)) {
      [reactions] = await pool.query(`
        SELECT * FROM reactions 
        WHERE targettype = ? AND targetid = ? AND isactive = ?
      `, ['post', postId, true]);
    }

    const counts = { like: 0, dislike: 0 };
    let userReaction = null;

    reactions.forEach(reaction => {
      counts[reaction.reactiontype]++;
      if (userId && String(reaction.userid) === String(userId)) {
        userReaction = reaction.reactiontype;
      }
    });

    res.json({
      success: true,
      reactions: {
        counts,
        userReaction
      }
    });
  } catch (error) {
    console.error('Error getting post reactions:', error);
    res.status(500).json({ 
      success: false, 
      error: { message: 'Erro ao buscar reações' } 
    });
  }
};

export const getCommentReactions = async (req, res) => {
  try {
    const { commentId } = req.params;
    const userId = req.userId || null;

    const searchCommentId = isNaN(commentId) ? commentId : parseInt(commentId);
    
    let [reactions] = await pool.query(`
      SELECT * FROM reactions 
      WHERE targettype = ? AND targetid = ? AND isactive = ?
    `, ['comment', searchCommentId, true]);

    if (reactions.length === 0 && !isNaN(commentId)) {
      [reactions] = await pool.query(`
        SELECT * FROM reactions 
        WHERE targettype = ? AND targetid = ? AND isactive = ?
      `, ['comment', commentId, true]);
    }

    const counts = { like: 0, dislike: 0 };
    let userReaction = null;

    reactions.forEach(reaction => {
      counts[reaction.reactiontype]++;
      if (userId && String(reaction.userid) === String(userId)) {
        userReaction = reaction.reactiontype;
      }
    });

    res.json({
      success: true,
      reactions: {
        counts,
        userReaction
      }
    });
  } catch (error) {
    console.error('Error getting comment reactions:', error);
    res.status(500).json({ 
      success: false, 
      error: { message: 'Erro ao buscar reações' } 
    });
  }
};