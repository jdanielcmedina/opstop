import { getUser, refreshUser } from '../utils/auth.js';
import { usersAPI, mediaAPI } from '../utils/api.js';
import { Icons } from '../utils/icons.js';

export class EditProfileModal {
  static render() {
    return `
      <div class="modal-overlay hidden" id="edit-profile-modal">
        <div class="modal" style="max-width: 450px; max-height: 85vh; overflow-y: auto;">
          <div class="modal-header">
            <h2 class="modal-title">Editar Perfil</h2>
            <button class="modal-close" id="edit-profile-modal-close">&times;</button>
          </div>
          
          <form id="edit-profile-form">
            <!-- Avatar Section -->
            <div class="form-group" style="text-align: center; margin-bottom: 2rem;">
              <label class="form-label">Foto de Perfil</label>
              <div style="position: relative; display: inline-block;">
                <div id="avatar-preview" style="width: 120px; height: 120px; border-radius: 50%; overflow: hidden; margin: 0 auto; border: 3px solid var(--border); background: var(--bg-secondary); display: flex; align-items: center; justify-content: center; cursor: pointer; position: relative;">
                  <img id="avatar-img" src="" alt="Avatar" style="width: 100%; height: 100%; object-fit: cover; display: none;">
                  <div id="avatar-placeholder" style="font-size: 3rem; color: var(--text-secondary);">
                    ${Icons.user}
                  </div>
                </div>
                <input type="file" id="avatar-input" accept="image/*" style="display: none;">
                <button type="button" class="btn btn-secondary btn-sm" id="btn-upload-avatar" style="margin-top: 0.5rem;">
                  Alterar Foto
                </button>
                <button type="button" class="btn btn-ghost btn-sm" id="btn-remove-avatar" style="margin-top: 0.5rem; margin-left: 0.5rem; display: none;">
                  Remover
                </button>
              </div>
            </div>

            <!-- Username -->
            <div class="form-group">
              <label class="form-label">Nome de Utilizador *</label>
              <input type="text" class="input" id="profile-username" required minlength="3" placeholder="username">
            </div>

            <!-- Email -->
            <div class="form-group">
              <label class="form-label">Email *</label>
              <input type="email" class="input" id="profile-email" required placeholder="email@exemplo.com">
            </div>

            <!-- Vehicle Type -->
            <div class="form-group">
              <label class="form-label">Tipo de Veículo</label>
              <select class="input" id="profile-vehicle-type">
                <option value="">Seleciona um tipo</option>
                <option value="carro">Carro</option>
                <option value="mota">Mota</option>
                <option value="camião">Camião</option>
                <option value="autocarro">Autocarro</option>
                <option value="outro">Outro</option>
              </select>
            </div>

            <!-- Authority Agent -->
            <div class="form-group">
              <label class="form-label" style="display: flex; align-items: center; gap: 0.5rem;">
                <input type="checkbox" id="profile-is-authority" style="width: auto;">
                <span>Sou agente da autoridade</span>
              </label>
            </div>

            <!-- Authority Type (shown only if isAuthorityAgent is checked) -->
            <div class="form-group" id="authority-type-group" style="display: none;">
              <label class="form-label">Tipo de Autoridade</label>
              <select class="input" id="profile-authority-type">
                <option value="">Seleciona</option>
                <option value="PSP">PSP</option>
                <option value="GNR">GNR</option>
                <option value="Outro">Outro</option>
              </select>
            </div>

            <!-- Actions -->
            <div class="form-group" style="display: flex; gap: 0.5rem; justify-content: flex-end; margin-top: 1.5rem;">
              <button type="button" class="btn btn-secondary" id="edit-profile-cancel-btn">Cancelar</button>
              <button type="submit" class="btn btn-primary" id="edit-profile-submit-btn">Guardar Alterações</button>
            </div>
          </form>
        </div>
      </div>
    `;
  }

  static init() {
    const modal = document.getElementById('edit-profile-modal');
    const closeBtn = document.getElementById('edit-profile-modal-close');
    const cancelBtn = document.getElementById('edit-profile-cancel-btn');
    const form = document.getElementById('edit-profile-form');
    const submitBtn = document.getElementById('edit-profile-submit-btn');
    const avatarInput = document.getElementById('avatar-input');
    const uploadBtn = document.getElementById('btn-upload-avatar');
    const removeBtn = document.getElementById('btn-remove-avatar');
    const avatarPreview = document.getElementById('avatar-preview');
    const avatarImg = document.getElementById('avatar-img');
    const avatarPlaceholder = document.getElementById('avatar-placeholder');
    const isAuthorityCheckbox = document.getElementById('profile-is-authority');
    const authorityTypeGroup = document.getElementById('authority-type-group');

    // Track if avatar was removed
    let avatarRemoved = false;

    // Open modal event
    document.addEventListener('modal:open', async (e) => {
      if (e.detail.modal === 'edit-profile') {
        avatarRemoved = false; // Reset on open
        await this.loadUserData();
        modal.classList.remove('hidden');
      }
    });

    // Close modal
    const closeModal = () => {
      modal.classList.add('hidden');
      form.reset();
    };

    closeBtn.addEventListener('click', closeModal);
    if (cancelBtn) {
      cancelBtn.addEventListener('click', closeModal);
    }

    modal.addEventListener('click', (e) => {
      if (e.target === modal) {
        closeModal();
      }
    });

    // Avatar upload
    uploadBtn.addEventListener('click', () => {
      avatarInput.click();
    });

    avatarPreview.addEventListener('click', () => {
      avatarInput.click();
    });

    avatarInput.addEventListener('change', async (e) => {
      const file = e.target.files[0];
      if (!file) return;

      // Reset removed flag when new file is selected
      avatarRemoved = false;

      // Validate file size (2MB max)
      if (file.size > 2 * 1024 * 1024) {
        alert('A imagem deve ter no máximo 2MB.');
        return;
      }

      // Validate file type
      if (!file.type.startsWith('image/')) {
        alert('Por favor, seleciona uma imagem válida.');
        return;
      }

      // Show preview
      const reader = new FileReader();
      reader.onload = (e) => {
        avatarImg.src = e.target.result;
        avatarImg.style.display = 'block';
        avatarPlaceholder.style.display = 'none';
        removeBtn.style.display = 'inline-block';
      };
      reader.readAsDataURL(file);
    });

    // Remove avatar
    removeBtn.addEventListener('click', () => {
      avatarInput.value = '';
      avatarImg.src = '';
      avatarImg.style.display = 'none';
      avatarPlaceholder.style.display = 'block';
      removeBtn.style.display = 'none';
      avatarRemoved = true;
    });

    // Toggle authority type field
    isAuthorityCheckbox.addEventListener('change', () => {
      if (isAuthorityCheckbox.checked) {
        authorityTypeGroup.style.display = 'block';
      } else {
        authorityTypeGroup.style.display = 'none';
        document.getElementById('profile-authority-type').value = '';
      }
    });

    // Form submit
    form.addEventListener('submit', async (e) => {
      e.preventDefault();

      const username = document.getElementById('profile-username').value.trim();
      const email = document.getElementById('profile-email').value.trim();
      const vehicleType = document.getElementById('profile-vehicle-type').value || null;
      const isAuthorityAgent = isAuthorityCheckbox.checked;
      const authorityType = isAuthorityAgent ? (document.getElementById('profile-authority-type').value || null) : null;

      if (!username || !email) {
        alert('Nome de utilizador e email são obrigatórios.');
        return;
      }

      submitBtn.disabled = true;
      submitBtn.textContent = 'A guardar...';

      try {
      // Upload avatar if changed
      const avatarFile = avatarInput.files[0];
      let avatarUrl = null;
      
      if (avatarFile) {
        // Use Appwrite Storage for avatar upload
        const avatarData = await usersAPI.uploadAvatar(avatarFile);
        avatarUrl = avatarData.avatarUrl;
      }

        // Update profile
        const updateData = {
          username,
          email,
          vehicleType,
          isAuthorityAgent,
          authorityType
        };

        // Handle avatar changes
        if (avatarRemoved) {
          // User clicked remove button
          updateData.avatarUrl = null;
        } else if (avatarUrl) {
          // New avatar was uploaded
          updateData.avatarUrl = avatarUrl;
        }

        await usersAPI.updateProfile(updateData);

        // Refresh user data
        await refreshUser();

        submitBtn.textContent = '✓ Guardado';
        submitBtn.style.background = 'var(--success)';

        setTimeout(() => {
          closeModal();
          submitBtn.disabled = false;
          submitBtn.textContent = 'Guardar Alterações';
          submitBtn.style.background = '';
          
          // Reload page to update header avatar
          window.location.reload();
        }, 1000);
      } catch (error) {
        alert('Erro ao atualizar perfil: ' + (error.error || error.message));
        submitBtn.disabled = false;
        submitBtn.textContent = 'Guardar Alterações';
      }
    });
  }

  static async loadUserData() {
    const user = getUser();
    if (!user) return;

    // Load full user data
    try {
      const userData = await usersAPI.getMe();
      
      // Populate form
      document.getElementById('profile-username').value = userData.username || '';
      document.getElementById('profile-email').value = userData.email || '';
      document.getElementById('profile-vehicle-type').value = userData.vehicleType || '';
      document.getElementById('profile-is-authority').checked = userData.isAuthorityAgent || false;
      document.getElementById('profile-authority-type').value = userData.authorityType || '';

      // Show/hide authority type field
      const authorityTypeGroup = document.getElementById('authority-type-group');
      if (userData.isAuthorityAgent) {
        authorityTypeGroup.style.display = 'block';
      }

      // Load avatar
      const avatarImg = document.getElementById('avatar-img');
      const avatarPlaceholder = document.getElementById('avatar-placeholder');
      const removeBtn = document.getElementById('btn-remove-avatar');

      if (userData.avatarUrl) {
        avatarImg.src = userData.avatarUrl;
        avatarImg.style.display = 'block';
        avatarPlaceholder.style.display = 'none';
        removeBtn.style.display = 'inline-block';
      } else {
        avatarImg.src = '';
        avatarImg.style.display = 'none';
        avatarPlaceholder.style.display = 'block';
        removeBtn.style.display = 'none';
      }
    } catch (error) {
      console.error('Error loading user data:', error);
      // Use cached user data as fallback
      document.getElementById('profile-username').value = user.username || '';
      document.getElementById('profile-email').value = user.email || '';
      document.getElementById('profile-vehicle-type').value = user.vehicleType || '';
      document.getElementById('profile-is-authority').checked = user.isAuthorityAgent || false;
      document.getElementById('profile-authority-type').value = user.authorityType || '';
    }
  }
}

