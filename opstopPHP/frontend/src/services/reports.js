import api from '../config/api';

export async function createReport(targetType, targetId, reason, description = null) {
  try {
    const response = await api.post('/reports', {
      targetType,
      targetId,
      reason,
      description
    });
    
    if (response.data.success) {
      return {
        success: true,
        report: response.data.report
      };
    }
    
    return { success: false, error: { message: 'Erro ao criar denúncia' } };
  } catch (error) {
    console.error('Error creating report:', error);
    return { 
      success: false, 
      error: { message: error.response?.data?.error || error.message || 'Erro ao criar denúncia' } 
    };
  }
}
