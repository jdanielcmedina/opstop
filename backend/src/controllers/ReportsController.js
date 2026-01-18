import pool from '../config/database.js';

export const createReport = async (req, res) => {
  try {
    const userId = req.userId;
    
    if (!userId) {
      return res.status(401).json({ 
        success: false, 
        error: { message: 'Não autenticado' } 
      });
    }

    const { targetType, targetId, reason, description } = req.body;

    if (!targetType || !targetId || !reason) {
      return res.status(400).json({ 
        success: false, 
        error: { message: 'targetType, targetId e reason são obrigatórios' } 
      });
    }

    if (!['post', 'comment'].includes(targetType)) {
      return res.status(400).json({ 
        success: false, 
        error: { message: 'targetType deve ser "post" ou "comment"' } 
      });
    }

    if (!['spam', 'harassment', 'inappropriate', 'misinformation', 'other'].includes(reason)) {
      return res.status(400).json({ 
        success: false, 
        error: { message: 'reason inválido' } 
      });
    }

    // Check if target exists
    const targetTable = targetType === 'post' ? 'posts' : 'comments';
    const [targets] = await pool.query(
      `SELECT id FROM ${targetTable} WHERE id = ? AND isactive = ?`,
      [targetId, true]
    );

    if (targets.length === 0) {
      return res.status(404).json({ 
        success: false, 
        error: { message: `${targetType} não encontrado` } 
      });
    }

    // Check if user already reported this target
    const [existing] = await pool.query(`
      SELECT id FROM reports 
      WHERE reporterid = ? AND targettype = ? AND targetid = ?
    `, [userId, targetType, targetId]);

    if (existing.length > 0) {
      return res.status(409).json({ 
        success: false, 
        error: { message: 'Já denunciaste este conteúdo' } 
      });
    }

    // Create report
    const [result] = await pool.query(`
      INSERT INTO reports (reporterid, targettype, targetid, reason, description, status, createdat)
      VALUES (?, ?, ?, ?, ?, 'pending', NOW())
      RETURNING id
    `, [userId, targetType, targetId, reason, description || null]);

    res.status(201).json({
      success: true,
      reportId: result.insertId || (result.length > 0 ? result[0].id : null),
      message: 'Denúncia enviada com sucesso'
    });
  } catch (error) {
    console.error('Error creating report:', error);
    res.status(500).json({ 
      success: false, 
      error: { message: 'Erro ao criar denúncia' } 
    });
  }
};
