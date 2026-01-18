import pool from '../config/database.js';
import { StorageService } from '../services/StorageService.js';

export const getComments = async (req, res) => {
  try {
    const { postId } = req.params;
    const userId = req.userId || null;

    // Try INT first if numeric, then STRING
    let comments = [];
    
    if (isNaN(postId)) {
      // String ID
      const [results] = await pool.query(`
        SELECT 
          comments.id,
          comments.postid,
          comments.userid,
          comments.parentcommentid,
          comments.content,
          comments.imageurl,
          comments.isactive,
          comments.createdat,
          comments.updatedat,
          users.id as authorId,
          users.username,
          users.avatar as authorAvatar
        FROM comments
        INNER JOIN users ON comments.userid = users.id
        WHERE comments.postid = ? AND comments.isactive = ? AND comments.parentcommentid IS NULL
        ORDER BY comments.createdat ASC
      `, [postId, true]);
      comments = results;
    } else {
      // Try INT first
      const [resultsInt] = await pool.query(`
        SELECT 
          comments.id,
          comments.postid,
          comments.userid,
          comments.parentcommentid,
          comments.content,
          comments.imageurl,
          comments.isactive,
          comments.createdat,
          comments.updatedat,
          users.id as authorId,
          users.username,
          users.avatar as authorAvatar
        FROM comments
        INNER JOIN users ON comments.userid = users.id
        WHERE comments.postid = ? AND comments.isactive = ? AND comments.parentcommentid IS NULL
        ORDER BY comments.createdat ASC
      `, [parseInt(postId), true]);
      
      if (resultsInt.length > 0) {
        comments = resultsInt;
      } else {
        // Try STRING
        const [resultsStr] = await pool.query(`
          SELECT 
            comments.id,
            comments.postid,
            comments.userid,
            comments.parentcommentid,
            comments.content,
            comments.imageurl,
            comments.isactive,
            comments.createdat,
            comments.updatedat,
            users.id as authorId,
            users.username,
            users.avatar as authorAvatar
          FROM comments
          INNER JOIN users ON comments.userid = users.id
          WHERE comments.postid = ? AND comments.isactive = ? AND comments.parentcommentid IS NULL
          ORDER BY comments.createdat ASC
        `, [postId, true]);
        comments = resultsStr;
      }
    }

    const commentIds = comments.map(c => c.id);
    let replies = [];
    
    if (commentIds.length > 0) {
      const [repliesResults] = await pool.query(`
        SELECT 
          comments.id,
          comments.postid,
          comments.userid,
          comments.parentcommentid,
          comments.content,
          comments.imageurl,
          comments.isactive,
          comments.createdat,
          comments.updatedat,
          users.id as authorId,
          users.username,
          users.avatar as authorAvatar
        FROM comments
        INNER JOIN users ON comments.userid = users.id
        WHERE comments.postid = ? AND comments.isactive = ? AND comments.parentcommentid IN (?)
        ORDER BY comments.createdat ASC
      `, [isNaN(postId) ? postId : parseInt(postId), true, commentIds]);
      replies = repliesResults;
    }

    // Get reactions for all comments
    const allCommentIds = [...commentIds, ...replies.map(r => r.id)];
    const reactionsMap = {};
    
    if (allCommentIds.length > 0) {
      const [reactions] = await pool.query(`
        SELECT targetid, reactiontype, userid
        FROM reactions
        WHERE targettype = ? AND targetid IN (?) AND isactive = ?
      `, ['comment', allCommentIds, true]);

      reactions.forEach(reaction => {
        const commentId = String(reaction.targetid);
        if (!reactionsMap[commentId]) {
          reactionsMap[commentId] = { counts: { like: 0, dislike: 0 }, userReaction: null };
        }
        reactionsMap[commentId].counts[reaction.reactiontype]++;
        if (userId && String(reaction.userid) === String(userId)) {
          reactionsMap[commentId].userReaction = reaction.reactiontype;
        }
      });
    }

    // Format comments with replies
    const formattedComments = comments.map(comment => {
      const commentReplies = replies
        .filter(reply => String(reply.parentcommentid) === String(comment.id))
        .map(reply => ({
          id: reply.id,
          postId: reply.postid,
          userId: reply.userid,
          parentCommentId: reply.parentcommentid,
          content: reply.content,
          imageUrl: reply.imageurl,
          isActive: reply.isactive,
          createdAt: reply.createdat,
          profile: {
            id: reply.authorId,
            username: reply.username,
            avatarUrl: reply.authorAvatar
          },
          reactions: reactionsMap[String(reply.id)] || { counts: { like: 0, dislike: 0 }, userReaction: null }
        }));

      return {
        id: comment.id,
        postId: comment.postid,
        userId: comment.userid,
        parentCommentId: comment.parentcommentid,
        content: comment.content,
        imageUrl: comment.imageurl,
        isActive: comment.isactive,
        createdAt: comment.createdat,
        profile: {
          id: comment.authorId,
          // Email removed for GDPR compliance
          username: comment.username,
          avatarUrl: comment.authorAvatar
        },
        replies: commentReplies,
        reactions: reactionsMap[String(comment.id)] || { counts: { like: 0, dislike: 0 }, userReaction: null }
      };
    });

    res.json({ success: true, comments: formattedComments });
  } catch (error) {
    console.error('Error getting comments:', error);
    res.status(500).json({ 
      success: false, 
      error: { message: 'Erro ao buscar comentários' } 
    });
  }
};

export const createComment = async (req, res) => {
  try {
    const userId = req.userId;
    if (!userId) {
      return res.status(401).json({ 
        success: false, 
        error: { message: 'Não autenticado' } 
      });
    }

    const { postId, content, parentCommentId } = req.body;

    if (!postId || !content) {
      return res.status(400).json({ 
        success: false, 
        error: { message: 'Post ID e conteúdo são obrigatórios' } 
      });
    }

    // Verify post exists
    const searchPostId = isNaN(postId) ? postId : parseInt(postId);
    const [posts] = await pool.query(
      'SELECT id FROM posts WHERE id = ? AND isactive = ?',
      [searchPostId, true]
    );
    
    if (posts.length === 0 && isNaN(postId) === false) {
      // Try string
      const [postsStr] = await pool.query(
        'SELECT id FROM posts WHERE id = ? AND isactive = ?',
        [postId, true]
      );
      if (postsStr.length === 0) {
        return res.status(404).json({ 
          success: false, 
          error: { message: 'Post não encontrado' } 
        });
      }
    } else if (posts.length === 0) {
      return res.status(404).json({ 
        success: false, 
        error: { message: 'Post não encontrado' } 
      });
    }

    // Handle file upload
    let imageUrl = null;
    if (req.file) {
      const result = StorageService.uploadFile(req.file);
      if (result.success) {
        imageUrl = result.url;
      }
    }

    const [result] = await pool.query(`
      INSERT INTO comments (postid, userid, parentcommentid, content, imageurl, createdat)
      VALUES (?, ?, ?, ?, ?, NOW())
      RETURNING id
    `, [postId, userId, parentCommentId || null, content, imageUrl]);

    res.status(201).json({
      success: true,
      commentId: result.insertId || (result.length > 0 ? result[0].id : null),
      message: 'Comentário criado com sucesso'
    });
  } catch (error) {
    console.error('Error creating comment:', error);
    res.status(500).json({ 
      success: false, 
      error: { message: 'Erro ao criar comentário' } 
    });
  }
};

export const updateComment = async (req, res) => {
  try {
    const userId = req.userId;
    const { id } = req.params;
    const { content } = req.body;

    if (!userId) {
      return res.status(401).json({ 
        success: false, 
        error: { message: 'Não autenticado' } 
      });
    }

    // Check ownership
    const [comments] = await pool.query(
      'SELECT userid FROM comments WHERE id = ?',
      [id]
    );

    if (comments.length === 0) {
      return res.status(404).json({ 
        success: false, 
        error: { message: 'Comentário não encontrado' } 
      });
    }

    if (String(comments[0].userid) !== String(userId)) {
      return res.status(403).json({ 
        success: false, 
        error: { message: 'Não tens permissão para editar este comentário' } 
      });
    }

    await pool.query(
      'UPDATE comments SET content = ?, updatedat = NOW() WHERE id = ?',
      [content, id]
    );

    res.json({ success: true, message: 'Comentário atualizado' });
  } catch (error) {
    console.error('Error updating comment:', error);
    res.status(500).json({ 
      success: false, 
      error: { message: 'Erro ao atualizar comentário' } 
    });
  }
};

export const deleteComment = async (req, res) => {
  try {
    const userId = req.userId;
    const { id } = req.params;

    if (!userId) {
      return res.status(401).json({ 
        success: false, 
        error: { message: 'Não autenticado' } 
      });
    }

    // Check ownership
    const [comments] = await pool.query(
      'SELECT userid FROM comments WHERE id = ?',
      [id]
    );

    if (comments.length === 0) {
      return res.status(404).json({ 
        success: false, 
        error: { message: 'Comentário não encontrado' } 
      });
    }

    if (String(comments[0].userid) !== String(userId)) {
      return res.status(403).json({ 
        success: false, 
        error: { message: 'Não tens permissão para eliminar este comentário' } 
      });
    }

    // Soft delete
    await pool.query(
      'UPDATE comments SET isactive = ?, updatedat = NOW() WHERE id = ?',
      [false, id]
    );

    res.json({ success: true, message: 'Comentário eliminado' });
  } catch (error) {
    console.error('Error deleting comment:', error);
    res.status(500).json({ 
      success: false, 
      error: { message: 'Erro ao eliminar comentário' } 
    });
  }
};