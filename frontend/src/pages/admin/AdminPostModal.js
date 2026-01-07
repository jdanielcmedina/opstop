import { Icons } from '../../utils/icons.js';
import { adminAPI, mediaAPI } from '../../utils/api.js';

import { showConfirmModal } from '../../utils/confirmModal.js';

export class AdminPostModal {
  static async viewPostModal(postId) {
    try {
      window.currentPostModalId = postId;
      const [post, reactions, comments, stats] = await Promise.all([
        adminAPI.getPost(postId),
        adminAPI.getPostReactions(postId),
        adminAPI.getPostComments(postId),
        adminAPI.getPostStats(postId)
      ]);

      if (!post) {
        alert('Publicação não encontrada');
        return;
      }

      const categoryLabels = {
        stop: 'Operações',
        accident: 'Acidentes',
        roubados: 'Roubados',
        condicionamentos: 'Condicionamentos',
        other: 'Outros'
      };

      const reactionIcons = {
        like: Icons.thumbsUp,
        love: Icons.heart,
        haha: Icons.laugh,
        wow: Icons.surprise,
        sad: Icons.sad,
        angry: Icons.angry
      };

      const reactionLabels = {
        like: 'Gosto',
        love: 'Amo',
        haha: 'Haha',
        wow: 'Uau',
        sad: 'Triste',
        angry: 'Zangado'
      };

      const reactionCounts = reactions.counts || {};
      const totalReactions = reactions.total || 0;
      const topReaction = Object.entries(reactionCounts)
        .filter(([_, count]) => count > 0)
        .sort(([_, a], [__, b]) => b - a)[0];

      const modalContent = `
        <div class="post-modal-container" style="max-width: 1000px; width: calc(100% - 2rem); max-height: 90vh; background: var(--bg-primary); border-radius: var(--radius-md); display: flex; flex-direction: column; overflow: hidden;">
          <!-- Header -->
          <div style="padding: 1rem; border-bottom: 1px solid var(--border); display: flex; justify-content: space-between; align-items: center; flex-shrink: 0;">
            <h2 style="margin: 0; font-size: 1.25rem; font-weight: 600;">Detalhes da Publicação</h2>
            <button onclick="AdminPage.closeModal({target: {id: 'admin-modal-overlay'}})" style="background: none; border: none; font-size: 1.5rem; cursor: pointer; color: var(--text-secondary); padding: 0; width: 32px; height: 32px; display: flex; align-items: center; justify-content: center; border-radius: 50%;">&times;</button>
          </div>

          <!-- Desktop: 3 Columns Layout -->
          <div class="post-modal-content-desktop" style="display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 0; flex: 1; overflow: hidden; min-height: 0;">
            <!-- Column 1: Post Details -->
            <div style="border-right: 1px solid var(--border); overflow-y: auto; padding: 1.5rem;">
              <!-- Author Info -->
              <div style="display: flex; align-items: center; gap: 0.75rem; margin-bottom: 1rem;">
                <div style="width: 48px; height: 48px; border-radius: 50%; background: var(--primary); color: white; display: flex; align-items: center; justify-content: center; font-weight: 700; font-size: 1.25rem; flex-shrink: 0;">
                  ${post.userId?.username?.charAt(0).toUpperCase() || 'U'}
                </div>
                <div style="flex: 1;">
                  <div style="font-weight: 600; color: var(--text-primary);">${post.userId?.username || 'Anónimo'}</div>
                  <div style="font-size: 0.75rem; color: var(--text-secondary);">
                    ${post.createdAt ? new Date(post.createdAt).toLocaleDateString('pt-PT', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : 'N/A'}
                    ${post.district ? ` · ${post.district}` : ''}
                    ${post.isEdited && post.editedBy ? `
                      <span style="color: var(--warning); margin-left: 0.5rem;" title="Editado por ${post.editedBy.username} em ${post.editedAt ? new Date(post.editedAt).toLocaleDateString('pt-PT') : ''}">
                        · Editado por admin
                      </span>
                    ` : ''}
                  </div>
                </div>
                <div style="display: flex; gap: 0.5rem; flex-wrap: wrap;">
                  <span style="font-size: 0.75rem; padding: 0.25rem 0.5rem; background: var(--primary-light); color: var(--primary); border-radius: 12px; font-weight: 600;">
                    ${categoryLabels[post.category] || post.category}
                  </span>
                  <span style="font-size: 0.75rem; padding: 0.25rem 0.5rem; background: ${post.isActive ? 'var(--success-light)' : 'var(--danger-light)'}; color: ${post.isActive ? 'var(--success)' : 'var(--danger)'}; border-radius: 12px; font-weight: 600;">
                    ${post.isActive ? 'Ativo' : 'Inativo'}
                  </span>
                </div>
              </div>

              <!-- Post Text -->
              <div style="margin-bottom: 1rem; color: var(--text-primary); line-height: 1.6; white-space: pre-wrap; word-wrap: break-word;">
                ${post.description || 'Sem descrição'}
              </div>

              <!-- Media -->
              ${post.mediaUrls && post.mediaUrls.length > 0 ? `
                <div style="margin-bottom: 1rem; border-radius: var(--radius-md); overflow: hidden;">
                  ${post.mediaUrls.length === 1 ? `
                    <img src="${mediaAPI.getUrl(post.mediaUrls[0])}" alt="Post media" style="width: 100%; max-height: 400px; object-fit: contain; background: var(--bg-secondary);">
                  ` : `
                    <div style="display: grid; grid-template-columns: ${post.mediaUrls.length === 2 ? '1fr 1fr' : '1fr 1fr'}; gap: 0.25rem;">
                      ${post.mediaUrls.slice(0, 4).map((fileId, idx) => {
                        const mediaUrl = mediaAPI.getUrl(fileId);
                        return `
                        <img src="${mediaUrl}" alt="Media ${idx + 1}" style="width: 100%; height: ${post.mediaUrls.length > 2 ? '150px' : '200px'}; object-fit: cover; cursor: pointer;" onclick="window.open('${mediaUrl}', '_blank')">
                      `;
                      }).join('')}
                    </div>
                  `}
                </div>
              ` : ''}

              <!-- Action Buttons -->
              <div style="padding: 0.75rem 0; border-top: 1px solid var(--border); margin-top: 1rem; display: flex; gap: 0.5rem; flex-wrap: wrap;">
                <button class="btn btn-sm btn-secondary" onclick="AdminPage.editPostForm('${postId}')" style="flex: 1; min-width: 100px; display: flex; align-items: center; justify-content: center; gap: 0.25rem; font-size: 0.875rem;">
                  <span style="display: inline-flex; align-items: center; width: 14px; height: 14px;">${Icons.edit}</span>
                  Editar
                </button>
                ${post.isActive ? `
                  <button class="btn btn-sm btn-warning" onclick="AdminPage.removePost('${postId}')" style="flex: 1; min-width: 100px; display: flex; align-items: center; justify-content: center; gap: 0.25rem; font-size: 0.875rem;">
                    <span style="display: inline-flex; align-items: center; width: 14px; height: 14px;">${Icons.ban}</span>
                    Desativar
                  </button>
                ` : `
                  <button class="btn btn-sm btn-primary" onclick="AdminPage.activatePost('${postId}')" style="flex: 1; min-width: 100px; display: flex; align-items: center; justify-content: center; gap: 0.25rem; font-size: 0.875rem;">
                    <span style="display: inline-flex; align-items: center; width: 14px; height: 14px;">${Icons.checkCircle}</span>
                    Ativar
                  </button>
                `}
                <button class="btn btn-sm btn-danger" onclick="AdminPage.deletePost('${postId}')" style="flex: 1; min-width: 100px; display: flex; align-items: center; justify-content: center; gap: 0.25rem; font-size: 0.875rem;">
                  <span style="display: inline-flex; align-items: center; width: 14px; height: 14px;">${Icons.trash}</span>
                  Eliminar
                </button>
              </div>
            </div>

            <!-- Column 2: Comments -->
            <div style="border-right: 1px solid var(--border); overflow-y: auto; padding: 1.5rem; display: flex; flex-direction: column;">
              <h3 style="font-size: 1rem; font-weight: 600; margin-bottom: 1rem; color: var(--text-primary); display: flex; align-items: center; gap: 0.5rem; flex-shrink: 0;">
                <span style="display: inline-flex; align-items: center; width: 18px; height: 18px;">${Icons.messageSquare}</span>
                Comentários (${comments.length || 0})
              </h3>
              <div id="post-comments-list" style="flex: 1; overflow-y: auto; min-height: 0;">
                ${comments.length > 0 ? comments.map(comment => `
                  <div style="padding: 0.75rem; margin-bottom: 0.75rem; background: var(--bg-secondary); border-radius: var(--radius-sm);">
                    <div style="display: flex; justify-content: space-between; align-items: start; margin-bottom: 0.5rem;">
                      <div style="display: flex; align-items: center; gap: 0.5rem; flex: 1; min-width: 0;">
                        <div style="width: 32px; height: 32px; border-radius: 50%; background: var(--primary); color: white; display: flex; align-items: center; justify-content: center; font-weight: 700; font-size: 0.75rem; flex-shrink: 0;">
                          ${comment.profiles?.username?.charAt(0).toUpperCase() || 'U'}
                        </div>
                        <div style="flex: 1; min-width: 0;">
                          <div style="font-weight: 600; font-size: 0.875rem; color: var(--text-primary); overflow: hidden; text-overflow: ellipsis; white-space: nowrap;">${comment.profiles?.username || 'Anónimo'}</div>
                          <div style="font-size: 0.625rem; color: var(--text-secondary);">
                            ${comment.createdAt ? new Date(comment.createdAt).toLocaleDateString('pt-PT', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' }) : ''}
                            ${comment.isEdited ? `<span style="color: var(--warning); margin-left: 0.25rem;" title="Editado por ${comment.editedBy?.username || 'admin'}">· Editado</span>` : ''}
                          </div>
                        </div>
                      </div>
                      <div style="display: flex; gap: 0.25rem; flex-shrink: 0;">
                        <button class="btn btn-xs btn-secondary" onclick="AdminPage.editCommentModal('${comment.id}')" title="Editar" style="padding: 0.25rem; width: 28px; height: 28px; display: flex; align-items: center; justify-content: center;">
                          <span style="display: inline-flex; align-items: center; width: 14px; height: 14px;">${Icons.edit}</span>
                        </button>
                        ${comment.isActive !== false ? `
                          <button class="btn btn-xs btn-danger" onclick="AdminPage.removeComment('${comment.id}')" title="Remover" style="padding: 0.25rem; width: 28px; height: 28px; display: flex; align-items: center; justify-content: center;">
                            <span style="display: inline-flex; align-items: center; width: 14px; height: 14px;">${Icons.trash}</span>
                          </button>
                        ` : `
                          <button class="btn btn-xs btn-primary" onclick="AdminPage.activateComment('${comment.id}')" title="Ativar" style="padding: 0.25rem; width: 28px; height: 28px; display: flex; align-items: center; justify-content: center;">
                            <span style="display: inline-flex; align-items: center; width: 14px; height: 14px;">${Icons.checkCircle}</span>
                          </button>
                        `}
                      </div>
                    </div>
                    <div style="color: var(--text-primary); font-size: 0.875rem; line-height: 1.5; white-space: pre-wrap; word-wrap: break-word;">
                      ${comment.text || comment.content || ''}
                    </div>
                    ${comment.replies && comment.replies.length > 0 ? `
                      <div style="margin-top: 0.75rem; padding-left: 1rem; border-left: 2px solid var(--border);">
                        ${comment.replies.map(reply => `
                          <div style="padding: 0.5rem; margin-bottom: 0.5rem; background: var(--bg-primary); border-radius: var(--radius-sm);">
                            <div style="display: flex; justify-content: space-between; align-items: start; margin-bottom: 0.25rem;">
                              <div style="display: flex; align-items: center; gap: 0.5rem; flex: 1; min-width: 0;">
                                <div style="width: 24px; height: 24px; border-radius: 50%; background: var(--primary); color: white; display: flex; align-items: center; justify-content: center; font-weight: 700; font-size: 0.625rem; flex-shrink: 0;">
                                  ${reply.profiles?.username?.charAt(0).toUpperCase() || 'U'}
                                </div>
                                <div style="flex: 1; min-width: 0;">
                                  <div style="font-weight: 600; font-size: 0.75rem; color: var(--text-primary); overflow: hidden; text-overflow: ellipsis; white-space: nowrap;">${reply.profiles?.username || 'Anónimo'}</div>
                                  <div style="font-size: 0.625rem; color: var(--text-secondary);">
                                    ${reply.createdAt ? new Date(reply.createdAt).toLocaleDateString('pt-PT', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' }) : ''}
                                    ${reply.isEdited ? `<span style="color: var(--warning); margin-left: 0.25rem;" title="Editado por ${reply.editedBy?.username || 'admin'}">· Editado</span>` : ''}
                                  </div>
                                </div>
                              </div>
                              <div style="display: flex; gap: 0.25rem; flex-shrink: 0;">
                                <button class="btn btn-xs btn-secondary" onclick="AdminPage.editCommentModal('${reply.id}')" title="Editar" style="padding: 0.25rem; width: 24px; height: 24px; display: flex; align-items: center; justify-content: center;">
                                  <span style="display: inline-flex; align-items: center; width: 12px; height: 12px;">${Icons.edit}</span>
                                </button>
                                ${reply.isActive !== false ? `
                                  <button class="btn btn-xs btn-danger" onclick="AdminPage.removeComment('${reply.id}')" title="Remover" style="padding: 0.25rem; width: 24px; height: 24px; display: flex; align-items: center; justify-content: center;">
                                    <span style="display: inline-flex; align-items: center; width: 12px; height: 12px;">${Icons.trash}</span>
                                  </button>
                                ` : `
                                  <button class="btn btn-xs btn-primary" onclick="AdminPage.activateComment('${reply.id}')" title="Ativar" style="padding: 0.25rem; width: 24px; height: 24px; display: flex; align-items: center; justify-content: center;">
                                    <span style="display: inline-flex; align-items: center; width: 12px; height: 12px;">${Icons.checkCircle}</span>
                                  </button>
                                `}
                              </div>
                            </div>
                            <div style="color: var(--text-primary); font-size: 0.75rem; line-height: 1.5; white-space: pre-wrap; word-wrap: break-word;">
                              ${reply.text || reply.content || ''}
                            </div>
                          </div>
                        `).join('')}
                      </div>
                    ` : ''}
                  </div>
                `).join('') : `
                  <div style="text-align: center; padding: 2rem; color: var(--text-secondary);">
                    Nenhum comentário ainda.
                  </div>
                `}
              </div>
            </div>

            <!-- Column 3: Stats (Views & Reactions with Tabs) -->
            <div style="overflow-y: auto; padding: 1.5rem; display: flex; flex-direction: column;">
              <!-- Tabs -->
              <div style="display: flex; gap: 0.5rem; margin-bottom: 1rem; border-bottom: 1px solid var(--border); flex-shrink: 0;">
                <button class="stats-tab-btn active" data-tab="views" onclick="AdminPage.switchStatsTab('views')" style="padding: 0.5rem 1rem; background: none; border: none; border-bottom: 2px solid var(--primary); color: var(--primary); font-weight: 600; font-size: 0.875rem; cursor: pointer;">
                  <span style="display: inline-flex; align-items: center; gap: 0.5rem;">
                    <span style="display: inline-flex; align-items: center; width: 16px; height: 16px;">${Icons.eye}</span>
                    Visualizações
                  </span>
                </button>
                <button class="stats-tab-btn" data-tab="reactions" onclick="AdminPage.switchStatsTab('reactions')" style="padding: 0.5rem 1rem; background: none; border: none; border-bottom: 2px solid transparent; color: var(--text-secondary); font-weight: 600; font-size: 0.875rem; cursor: pointer;">
                  <span style="display: inline-flex; align-items: center; gap: 0.5rem;">
                    <span style="display: inline-flex; align-items: center; width: 16px; height: 16px;">${topReaction ? reactionIcons[topReaction[0]] : Icons.thumbsUp}</span>
                    Reações
                  </span>
                </button>
              </div>

              <!-- Views Tab Content -->
              <div id="stats-tab-views" class="stats-tab-content" style="flex: 1; overflow-y: auto; min-height: 0;">
                <div style="margin-bottom: 1rem;">
                  <div style="display: flex; align-items: center; gap: 0.5rem; margin-bottom: 0.75rem;">
                    <span style="display: inline-flex; align-items: center; width: 24px; height: 24px; color: var(--text-primary);">${Icons.eye}</span>
                    <div>
                      <div style="font-weight: 700; font-size: 1.5rem; color: var(--text-primary);">${stats?.viewCount || post.viewCount || 0}</div>
                      <div style="font-size: 0.875rem; color: var(--text-secondary);">Total de visualizações</div>
                      ${stats?.uniqueViewers ? `<div style="font-size: 0.75rem; color: var(--text-tertiary); margin-top: 0.25rem;">${stats.uniqueViewers} utilizadores únicos</div>` : ''}
                    </div>
                  </div>

                  ${stats?.viewedByUsers && stats.viewedByUsers.length > 0 ? `
                    <div style="margin-bottom: 1rem;">
                      <div style="font-size: 0.75rem; font-weight: 600; color: var(--text-primary); margin-bottom: 0.75rem; text-transform: uppercase; letter-spacing: 0.5px;">Quem viu:</div>
                      <div style="display: flex; flex-direction: column; gap: 0.5rem; max-height: 300px; overflow-y: auto;">
                        ${stats.viewedByUsers.map(viewer => `
                          <div style="display: flex; align-items: center; gap: 0.75rem; padding: 0.5rem; background: var(--bg-secondary); border-radius: var(--radius-sm); font-size: 0.875rem;">
                            <div style="width: 32px; height: 32px; border-radius: 50%; background: var(--primary); color: white; display: flex; align-items: center; justify-content: center; font-weight: 700; font-size: 0.875rem; flex-shrink: 0;">
                              ${viewer.username?.charAt(0).toUpperCase() || 'U'}
                            </div>
                            <div style="flex: 1; min-width: 0;">
                              <div style="font-weight: 600; color: var(--text-primary); overflow: hidden; text-overflow: ellipsis; white-space: nowrap;">${viewer.username || 'Anónimo'}</div>
                              ${viewer.viewedAt ? `<div style="font-size: 0.75rem; color: var(--text-tertiary);">${new Date(viewer.viewedAt).toLocaleDateString('pt-PT', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })}</div>` : ''}
                            </div>
                          </div>
                        `).join('')}
                      </div>
                    </div>
                  ` : ''}

                  ${stats?.viewsByDistrict && Object.keys(stats.viewsByDistrict).length > 0 ? `
                    <div>
                      <div style="font-size: 0.75rem; font-weight: 600; color: var(--text-primary); margin-bottom: 0.75rem; text-transform: uppercase; letter-spacing: 0.5px;">Por distrito:</div>
                      <div style="display: flex; flex-direction: column; gap: 0.5rem;">
                        ${Object.entries(stats.viewsByDistrict).sort(([_, a], [__, b]) => b - a).map(([district, count]) => `
                          <div style="display: flex; justify-content: space-between; align-items: center; padding: 0.5rem 0.75rem; background: var(--bg-secondary); border-radius: var(--radius-sm); font-size: 0.875rem;">
                            <span style="color: var(--text-primary); font-weight: 500;">${district}</span>
                            <span style="font-weight: 700; color: var(--primary); font-size: 1rem;">${count}</span>
                          </div>
                        `).join('')}
                      </div>
                    </div>
                  ` : ''}
                </div>
              </div>

              <!-- Reactions Tab Content -->
              <div id="stats-tab-reactions" class="stats-tab-content" style="display: none; flex: 1; overflow-y: auto; min-height: 0;">
                <div style="margin-bottom: 1rem;">
                  <div style="display: flex; align-items: center; gap: 0.5rem; margin-bottom: 0.75rem;">
                    <span style="display: inline-flex; align-items: center; width: 24px; height: 24px; color: var(--text-primary);">${topReaction ? reactionIcons[topReaction[0]] : Icons.thumbsUp}</span>
                    <div>
                      <div style="font-weight: 700; font-size: 1.5rem; color: var(--text-primary);">${totalReactions}</div>
                      <div style="font-size: 0.875rem; color: var(--text-secondary);">Total de reações</div>
                    </div>
                  </div>

                  ${totalReactions > 0 ? `
                    <div style="display: flex; flex-direction: column; gap: 0.75rem;">
                      ${Object.entries(reactionCounts).filter(([_, count]) => count > 0).sort(([_, a], [__, b]) => b - a).map(([type, count]) => `
                        <div style="padding: 0.75rem; background: var(--bg-secondary); border-radius: var(--radius-sm);">
                          <div style="display: flex; align-items: center; justify-content: space-between; margin-bottom: 0.75rem;">
                            <div style="display: flex; align-items: center; gap: 0.75rem;">
                              <span style="display: inline-flex; align-items: center; width: 24px; height: 24px; color: var(--text-primary);">${reactionIcons[type]}</span>
                              <span style="font-weight: 600; color: var(--text-primary); font-size: 1rem;">${reactionLabels[type]}</span>
                            </div>
                            <span style="font-weight: 700; color: var(--primary); font-size: 1.25rem;">${count}</span>
                          </div>
                          ${stats?.reactedByUsers?.[type] && stats.reactedByUsers[type].length > 0 ? `
                            <div style="display: flex; flex-direction: column; gap: 0.5rem; max-height: 300px; overflow-y: auto;">
                              ${stats.reactedByUsers[type].map(user => `
                                <div style="display: flex; align-items: center; gap: 0.75rem; padding: 0.5rem; background: var(--bg-primary); border-radius: var(--radius-sm); font-size: 0.875rem;">
                                  <div style="width: 28px; height: 28px; border-radius: 50%; background: var(--primary); color: white; display: flex; align-items: center; justify-content: center; font-weight: 700; font-size: 0.75rem; flex-shrink: 0;">
                                    ${user.username?.charAt(0).toUpperCase() || 'U'}
                                  </div>
                                  <span style="font-weight: 500; color: var(--text-primary); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; flex: 1;">${user.username || 'Anónimo'}</span>
                                </div>
                              `).join('')}
                            </div>
                          ` : ''}
                        </div>
                      `).join('')}
                    </div>
                  ` : `
                    <div style="text-align: center; padding: 3rem 1rem; color: var(--text-tertiary); font-size: 0.875rem;">
                      Nenhuma reação ainda
                    </div>
                  `}
                </div>
              </div>
            </div>
          </div>

          <!-- Mobile: Tabs Layout (hidden on desktop) -->
          <div class="post-modal-content-mobile" style="display: none; flex: 1; overflow: hidden; flex-direction: column;">
            <!-- Mobile Tabs -->
            <div style="display: flex; gap: 0; border-bottom: 1px solid var(--border); flex-shrink: 0;">
              <button class="mobile-tab-btn active" data-tab="post" onclick="AdminPage.switchMobileTab('post')" style="flex: 1; padding: 0.75rem; background: none; border: none; border-bottom: 2px solid var(--primary); color: var(--primary); font-weight: 600; font-size: 0.875rem; cursor: pointer;">
                Publicação
              </button>
              <button class="mobile-tab-btn" data-tab="comments" onclick="AdminPage.switchMobileTab('comments')" style="flex: 1; padding: 0.75rem; background: none; border: none; border-bottom: 2px solid transparent; color: var(--text-secondary); font-weight: 600; font-size: 0.875rem; cursor: pointer;">
                Comentários
              </button>
              <button class="mobile-tab-btn" data-tab="stats" onclick="AdminPage.switchMobileTab('stats')" style="flex: 1; padding: 0.75rem; background: none; border: none; border-bottom: 2px solid transparent; color: var(--text-secondary); font-weight: 600; font-size: 0.875rem; cursor: pointer;">
                Estatísticas
              </button>
            </div>

            <!-- Mobile Tab Contents -->
            <div id="mobile-tab-post" class="mobile-tab-content" style="flex: 1; overflow-y: auto; padding: 1.5rem;">
              <!-- Same content as Column 1 -->
            </div>
            <div id="mobile-tab-comments" class="mobile-tab-content" style="display: none; flex: 1; overflow-y: auto; padding: 1.5rem;">
              <!-- Same content as Column 2 -->
            </div>
            <div id="mobile-tab-stats" class="mobile-tab-content" style="display: none; flex: 1; overflow-y: auto; padding: 1.5rem;">
              <!-- Same tabs as Column 3 -->
            </div>
          </div>
        </div>
      `;

      this.showModal(modalContent);
    } catch (error) {
      alert('Erro ao carregar detalhes da publicação: ' + (error.error || error.message));
      console.error('Error loading post details:', error);
    }
  }

  static switchStatsTab(tab) {
    document.querySelectorAll('.stats-tab-btn').forEach(btn => {
      btn.classList.remove('active');
      btn.style.borderBottomColor = 'transparent';
      btn.style.color = 'var(--text-secondary)';
    });
    document.querySelectorAll('.stats-tab-content').forEach(content => {
      content.style.display = 'none';
    });

    const activeBtn = document.querySelector(`.stats-tab-btn[data-tab="${tab}"]`);
    const activeContent = document.getElementById(`stats-tab-${tab}`);
    
    if (activeBtn) {
      activeBtn.classList.add('active');
      activeBtn.style.borderBottomColor = 'var(--primary)';
      activeBtn.style.color = 'var(--primary)';
    }
    if (activeContent) {
      activeContent.style.display = 'flex';
    }
  }

  static switchMobileTab(tab) {
    document.querySelectorAll('.mobile-tab-btn').forEach(btn => {
      btn.classList.remove('active');
      btn.style.borderBottomColor = 'transparent';
      btn.style.color = 'var(--text-secondary)';
    });
    document.querySelectorAll('.mobile-tab-content').forEach(content => {
      content.style.display = 'none';
    });

    const activeBtn = document.querySelector(`.mobile-tab-btn[data-tab="${tab}"]`);
    const activeContent = document.getElementById(`mobile-tab-${tab}`);
    
    if (activeBtn) {
      activeBtn.classList.add('active');
      activeBtn.style.borderBottomColor = 'var(--primary)';
      activeBtn.style.color = 'var(--primary)';
    }
    if (activeContent) {
      activeContent.style.display = 'flex';
    }
  }

  static showModal(content) {
    let overlay = document.getElementById('admin-modal-overlay');
    if (!overlay) {
      overlay = document.createElement('div');
      overlay.id = 'admin-modal-overlay';
      overlay.style.cssText = 'position: fixed; top: 0; left: 0; right: 0; bottom: 0; background: rgba(0,0,0,0.5); z-index: 10000; display: flex; align-items: center; justify-content: center; padding: 1rem;';
      overlay.onclick = this.closeModal;
      document.body.appendChild(overlay);
    }
    
    const modal = document.createElement('div');
    modal.style.cssText = 'position: relative; z-index: 10001;';
    modal.innerHTML = content;
    modal.onclick = (e) => e.stopPropagation();
    
    overlay.innerHTML = '';
    overlay.appendChild(modal);
    overlay.style.display = 'flex';

    // Responsive: show mobile layout on small screens
    const desktopLayout = modal.querySelector('.post-modal-content-desktop');
    const mobileLayout = modal.querySelector('.post-modal-content-mobile');
    
    if (window.innerWidth < 1024) {
      if (desktopLayout) desktopLayout.style.display = 'none';
      if (mobileLayout) mobileLayout.style.display = 'flex';
    } else {
      if (desktopLayout) desktopLayout.style.display = 'grid';
      if (mobileLayout) mobileLayout.style.display = 'none';
    }

    window.addEventListener('resize', () => {
      if (window.innerWidth < 1024) {
        if (desktopLayout) desktopLayout.style.display = 'none';
        if (mobileLayout) mobileLayout.style.display = 'flex';
      } else {
        if (desktopLayout) desktopLayout.style.display = 'grid';
        if (mobileLayout) mobileLayout.style.display = 'none';
      }
    });
  }

  static closeModal(e) {
    if (e.target.id === 'admin-modal-overlay' || e.target.closest('button[onclick*="closeModal"]')) {
      const overlay = document.getElementById('admin-modal-overlay');
      if (overlay) {
        overlay.style.display = 'none';
        overlay.innerHTML = '';
      }
      window.currentPostModalId = null;
    }
  }

  static async editPostForm(postId) {
    try {
      const post = await adminAPI.getPost(postId);
      if (!post) {
        alert('Publicação não encontrada');
        return;
      }

      const newDescription = prompt('Editar descrição da publicação:', post.description || '');
      if (newDescription === null) return;

      if (newDescription.trim() === '') {
        alert('A descrição não pode estar vazia');
        return;
      }

      await adminAPI.updatePost(postId, { 
        description: newDescription.trim(),
        isEdited: true,
        editedBy: JSON.parse(localStorage.getItem('user') || '{}').id
      });

      alert('Publicação editada com sucesso!');
      // Reload modal
      await this.viewPostModal(postId);
      // Reload posts list if exists
      if (window.AdminPosts && window.AdminPosts.loadPosts) {
        window.AdminPosts.loadPosts();
      }
    } catch (error) {
      alert('Erro ao editar publicação: ' + (error.error || error.message));
    }
  }

  static async removePost(postId) {
    const confirmed = await showConfirmModal({
      title: 'Remover Publicação',
      message: 'Tens a certeza que queres remover esta publicação? (A publicação ficará oculta mas não será eliminada)',
      confirmText: 'Remover',
      cancelText: 'Cancelar',
      danger: true
    });
    
    if (!confirmed) {
      return;
    }

    const reason = prompt('Motivo da remoção (opcional):');
    if (reason === null) return;

    try {
      await adminAPI.removePost(postId, reason || '');
      alert('Publicação removida com sucesso!');
      this.closeModal({ target: { id: 'admin-modal-overlay' } });
      // Reload posts list if exists
      if (window.AdminPosts && window.AdminPosts.loadPosts) {
        window.AdminPosts.loadPosts();
      }
    } catch (error) {
      alert('Erro ao remover publicação: ' + (error.error || error.message));
    }
  }

  static async activatePost(postId) {
    try {
      const post = await adminAPI.getPost(postId);
      if (!post) {
        alert('Publicação não encontrada');
        return;
      }

      await adminAPI.updatePost(postId, { isActive: !post.isActive });
      alert(`Publicação ${!post.isActive ? 'ativada' : 'desativada'} com sucesso!`);
      // Reload modal
      await this.viewPostModal(postId);
      // Reload posts list if exists
      if (window.AdminPosts && window.AdminPosts.loadPosts) {
        window.AdminPosts.loadPosts();
      }
    } catch (error) {
      alert('Erro ao alterar estado da publicação: ' + (error.error || error.message));
    }
  }

  static async deletePost(postId) {
    const confirmed = await showConfirmModal({
      title: 'Eliminar Permanentemente',
      message: 'Tens a certeza que queres ELIMINAR permanentemente esta publicação? Esta ação não pode ser desfeita!',
      confirmText: 'Eliminar Permanentemente',
      cancelText: 'Cancelar',
      danger: true
    });
    
    if (!confirmed) {
      return;
    }

    try {
      await adminAPI.deletePost(postId);
      alert('Publicação eliminada com sucesso!');
      this.closeModal({ target: { id: 'admin-modal-overlay' } });
      // Reload posts list if exists
      if (window.AdminPosts && window.AdminPosts.loadPosts) {
        window.AdminPosts.loadPosts();
      }
    } catch (error) {
      alert('Erro ao eliminar publicação: ' + (error.error || error.message));
    }
  }

  static async editCommentModal(commentId) {
    try {
      const comment = await adminAPI.getComment(commentId);
      if (!comment) {
        alert('Comentário não encontrado');
        return;
      }

      const newText = prompt('Editar comentário:', comment.text || '');
      if (newText === null) return;

      if (newText.trim() === '') {
        alert('O comentário não pode estar vazio');
        return;
      }

      await adminAPI.updateComment(commentId, { 
        text: newText.trim(),
        isEdited: true,
        editedBy: JSON.parse(localStorage.getItem('user') || '{}').id
      });

      alert('Comentário editado com sucesso!');
      // Reload modal if open
      if (window.currentPostModalId) {
        await this.viewPostModal(window.currentPostModalId);
      }
    } catch (error) {
      alert('Erro ao editar comentário: ' + (error.error || error.message));
    }
  }

  static async removeComment(commentId) {
    const confirmed = await showConfirmModal({
      title: 'Remover Comentário',
      message: 'Tens a certeza que queres remover este comentário? (O comentário ficará oculto mas não será eliminado)',
      confirmText: 'Remover',
      cancelText: 'Cancelar',
      danger: true
    });
    
    if (!confirmed) {
      return;
    }

    const reason = prompt('Motivo da remoção (opcional):');
    if (reason === null) return;

    try {
      await adminAPI.removeComment(commentId, reason || '');
      alert('Comentário removido com sucesso!');
      // Reload modal if open
      if (window.currentPostModalId) {
        await this.viewPostModal(window.currentPostModalId);
      }
    } catch (error) {
      alert('Erro ao remover comentário: ' + (error.error || error.message));
    }
  }

  static async activateComment(commentId) {
    try {
      const comment = await adminAPI.getComment(commentId);
      if (!comment) {
        alert('Comentário não encontrado');
        return;
      }

      await adminAPI.updateComment(commentId, { isActive: !comment.isActive });
      alert(`Comentário ${!comment.isActive ? 'ativado' : 'desativado'} com sucesso!`);
      // Reload modal if open
      if (window.currentPostModalId) {
        await this.viewPostModal(window.currentPostModalId);
      }
    } catch (error) {
      alert('Erro ao alterar estado do comentário: ' + (error.error || error.message));
    }
  }
}

// Make available globally
window.AdminPostModal = AdminPostModal;

