import pool from '../config/database.js';
import { StorageService } from '../services/StorageService.js';

export const getPosts = async (req, res) => {
  try {
    const {
      category = 'all',
      districts = '',
      userId = null,
      limit = 20,
      offset = 0,
      sortBy = 'recent'
    } = req.query;

    const currentUserId = req.userId || null;

    // Build WHERE clause
    let whereConditions = ['posts.isactive = ?'];
    const whereParams = [true];

    if (userId) {
      const searchUserId = isNaN(userId) ? userId : parseInt(userId);
      whereConditions.push('posts.userid = ?');
      whereParams.push(searchUserId);
    }

    if (category !== 'all') {
      whereConditions.push('posts.category = ?');
      whereParams.push(category);
    }

    if (districts) {
      const districtArray = districts.split(',').map(d => d.trim()).filter(d => d);
      if (districtArray.length > 0) {
        const placeholders = districtArray.map(() => '?').join(',');
        whereConditions.push(`posts.district IN (${placeholders})`);
        whereParams.push(...districtArray);
      }
    }

    const whereClause = whereConditions.join(' AND ');
    const orderClause = sortBy === 'popular' 
      ? 'posts.createdat DESC' 
      : 'posts.createdat DESC';

    // Get posts
    const [posts] = await pool.query(`
      SELECT 
        posts.id,
        posts.userid,
        posts.title,
        posts.description,
        posts.category,
        posts.district,
        posts.latitude,
        posts.longitude,
        posts.imageurl,
        posts.isactive,
        posts.createdat,
        posts.updatedat,
        users.id as authorId,
        users.username,
        users.avatar as authorAvatar
      FROM posts
      INNER JOIN users ON posts.userid = users.id
      WHERE ${whereClause}
      ORDER BY ${orderClause}
      LIMIT ? OFFSET ?
    `, [...whereParams, parseInt(limit), parseInt(offset)]);

    const postIds = posts.map(p => p.id);
    
    // Get comment counts and top comments
    const commentCounts = {};
    const topCommentsMap = {};
    const commentsByPostFormatted = {}; // Initialize outside if block
    
    if (postIds.length > 0) {
      // Get all root comments (parentcommentid IS NULL)
      const [allComments] = await pool.query(`
        SELECT 
          comments.id,
          comments.postid,
          comments.userid,
          comments.parentcommentid,
          comments.content,
          comments.imageurl,
          comments.createdat,
          comments.updatedat,
          users.id as authorId,
          users.username,
          users.avatar as authorAvatar
        FROM comments
        INNER JOIN users ON comments.userid = users.id
        WHERE comments.postid IN (?) AND comments.isactive = ? AND comments.parentcommentid IS NULL
        ORDER BY comments.createdat ASC
      `, [postIds, true]);

      // Count comments and group by post
      const commentsByPost = {};
      allComments.forEach(comment => {
        const postId = String(comment.postid); // Ensure string key for consistency
        if (!commentsByPost[postId]) {
          commentsByPost[postId] = [];
        }
        commentsByPost[postId].push(comment);
        commentCounts[postId] = (commentCounts[postId] || 0) + 1;
      });

      // Get replies for all comments
      const commentIds = allComments.map(c => c.id);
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
          WHERE comments.postid IN (?) AND comments.isactive = ? AND comments.parentcommentid IN (?)
          ORDER BY comments.createdat ASC
        `, [postIds, true, commentIds]);
        replies = repliesResults;
      }

      // Get reactions for all comments (including replies)
      const allCommentIds = [...commentIds, ...replies.map(r => r.id)];
      const commentReactionsMap = {};
      
      if (allCommentIds.length > 0) {
        const [commentReactions] = await pool.query(`
          SELECT targetid, reactiontype, userid
          FROM reactions
          WHERE targettype = ? AND targetid IN (?) AND isactive = ?
        `, ['comment', allCommentIds, true]);

        commentReactions.forEach(reaction => {
          const commentId = String(reaction.targetid);
          if (!commentReactionsMap[commentId]) {
            commentReactionsMap[commentId] = { counts: { like: 0, dislike: 0 }, userReaction: null };
          }
          commentReactionsMap[commentId].counts[reaction.reactiontype]++;
          if (currentUserId && String(reaction.userid) === String(currentUserId)) {
            commentReactionsMap[commentId].userReaction = reaction.reactiontype;
          }
        });
      }

      // Find top comment for each post (most likes)
      Object.keys(commentsByPost).forEach(postId => {
        let topComment = null;
        let topScore = -1;

        commentsByPost[postId].forEach(comment => {
          const likeCount = commentReactionsMap[String(comment.id)]?.counts?.like || 0;
          if (likeCount > topScore || (likeCount === topScore && !topComment)) {
            topScore = likeCount;
            topComment = comment;
          }
        });

        if (!topComment && commentsByPost[postId].length > 0) {
          topComment = commentsByPost[postId][0];
        }

        if (topComment) {
          topCommentsMap[postId] = {
            id: topComment.id,
            postId: topComment.postid,
            userId: topComment.userid,
            content: topComment.content,
            createdAt: topComment.createdat,
            profile: {
              id: topComment.authorId,
              username: topComment.username,
              avatarUrl: topComment.authorAvatar
            },
            reactions: commentReactionsMap[String(topComment.id)] || { counts: { like: 0, dislike: 0 }, userReaction: null },
            likeCount: commentReactionsMap[String(topComment.id)]?.counts?.like || 0
          };
        }
      });

      // Format all comments with replies for each post
      Object.keys(commentsByPost).forEach(postId => {
        const postComments = commentsByPost[postId];
        const postReplies = replies.filter(r => String(r.postid) === String(postId));
        
        const formattedComments = postComments
          .filter(comment => !comment.parentcommentid) // Only root comments
          .map(comment => {
            const commentReplies = postReplies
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
                reactions: commentReactionsMap[String(reply.id)] || { counts: { like: 0, dislike: 0 }, userReaction: null }
              }));

            return {
              id: comment.id,
              postId: comment.postid,
              userId: comment.userid,
              parentCommentId: comment.parentcommentid,
              content: comment.content,
              imageUrl: comment.imageurl || null,
              isActive: comment.isactive,
              createdAt: comment.createdat,
              profile: {
                id: comment.authorId,
                username: comment.username,
                avatarUrl: comment.authorAvatar
              },
              replies: commentReplies,
              reactions: commentReactionsMap[String(comment.id)] || { counts: { like: 0, dislike: 0 }, userReaction: null }
            };
          });
        
        commentsByPostFormatted[postId] = formattedComments;
      });
    }

    // Ensure all posts have comments array (even if empty)
    posts.forEach(post => {
      const postIdStr = String(post.id);
      if (!commentsByPostFormatted[postIdStr]) {
        commentsByPostFormatted[postIdStr] = [];
      }
    });

    // Get reactions for posts
    const reactionsMap = {};
    if (postIds.length > 0) {
      const [reactions] = await pool.query(`
        SELECT targetid, reactiontype, userid
        FROM reactions
        WHERE targettype = ? AND targetid IN (?) AND isactive = ?
      `, ['post', postIds, true]);

      reactions.forEach(reaction => {
        const postId = String(reaction.targetid);
        if (!reactionsMap[postId]) {
          reactionsMap[postId] = { counts: { like: 0, dislike: 0 }, userReaction: null };
        }
        reactionsMap[postId].counts[reaction.reactiontype]++;
        if (currentUserId && String(reaction.userid) === String(currentUserId)) {
          reactionsMap[postId].userReaction = reaction.reactiontype;
        }
      });
    }

    // Format posts
    const formattedPosts = posts.map(post => ({
      id: post.id,
      userId: post.userid,
      title: post.title,
      description: post.description,
      category: post.category,
      district: post.district,
      latitude: post.latitude,
      longitude: post.longitude,
      imageUrl: post.imageurl,
      isActive: post.isactive,
      createdAt: post.createdat,
      updatedAt: post.updatedat,
      profiles: {
        id: post.authorId,
        username: post.username,
        avatarUrl: post.authorAvatar
      },
      commentCount: commentCounts[String(post.id)] || commentCounts[post.id] || 0,
      topComment: topCommentsMap[String(post.id)] || topCommentsMap[post.id] || null,
      comments: commentsByPostFormatted[String(post.id)] || commentsByPostFormatted[post.id] || [], // Include full comments with replies and reactions
      reactions: reactionsMap[String(post.id)] || { counts: { like: 0, dislike: 0 }, userReaction: null }
    }));

    // Get total count
    const [countResult] = await pool.query(`
      SELECT COUNT(*) as total
      FROM posts
      WHERE ${whereClause}
    `, whereParams);

    res.json({
      success: true,
      posts: formattedPosts,
      total: countResult[0].total
    });
  } catch (error) {
    console.error('Error getting posts:', error);
    res.status(500).json({ 
      success: false, 
      error: { message: 'Erro ao buscar posts' } 
    });
  }
};

export const createPost = async (req, res) => {
  try {
    const userId = req.userId;
    if (!userId) {
      return res.status(401).json({ 
        success: false, 
        error: { message: 'Não autenticado' } 
      });
    }

    const { title, description, category, district, latitude, longitude } = req.body;

    if (!title || !category || !district) {
      return res.status(400).json({ 
        success: false, 
        error: { message: 'Título, categoria e distrito são obrigatórios' } 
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
      INSERT INTO posts (userid, title, description, category, district, latitude, longitude, imageurl, createdat)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, NOW())
      RETURNING id
    `, [userId, title, description, category, district, latitude || null, longitude || null, imageUrl]);

    const postId = result.insertId || (result.length > 0 ? result[0].id : null);

    // Get created post with user info
    const [posts] = await pool.query(`
      SELECT 
        posts.*,
        users.id as authorId,
        users.username,
        users.avatar as authorAvatar
      FROM posts
      INNER JOIN users ON posts.userid = users.id
      WHERE posts.id = ?
    `, [postId]);

    const post = posts[0];

    res.status(201).json({
      success: true,
      post: {
        id: post.id,
        userId: post.userid,
        title: post.title,
        description: post.description,
        category: post.category,
        district: post.district,
        latitude: post.latitude,
        longitude: post.longitude,
        imageUrl: post.imageurl,
        isActive: post.isactive,
        createdAt: post.createdat,
        updatedAt: post.updatedat,
        profiles: {
          id: post.authorId,
          username: post.username,
          avatarUrl: post.authorAvatar
        }
      }
    });
  } catch (error) {
    console.error('Error creating post:', error);
    res.status(500).json({ 
      success: false, 
      error: { message: 'Erro ao criar post' } 
    });
  }
};