import { databases, COLLECTIONS, DATABASE_ID, ID, account } from '@/config/appwrite';

/**
 * Create a report
 */
export async function createReport(targetType, targetId, reason, description = null) {
  try {
    // Get current user
    const currentUser = await account.get();
    const userId = currentUser.$id;

    // Create report document
    const report = await databases.createDocument(
      DATABASE_ID,
      COLLECTIONS.REPORTS,
      ID.unique(),
      {
        reporterId: userId,
        targetType,
        targetId: String(targetId),
        reason,
        description: description || null,
        status: 'pending'
      }
    );

    return {
      success: true,
      report: {
        id: report.$id,
        reporterId: report.reporterId,
        targetType: report.targetType,
        targetId: report.targetId,
        reason: report.reason,
        description: report.description,
        status: report.status,
        createdAt: report.$createdAt
      }
    };
  } catch (error) {
    console.error('Error creating report:', error);
    return {
      success: false,
      error: { message: error.message || 'Erro ao criar denúncia' }
    };
  }
}
