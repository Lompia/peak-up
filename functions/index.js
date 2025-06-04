const functions = require('firebase-functions');
const admin = require('firebase-admin');

admin.initializeApp();

exports.deleteUser = functions.https.onCall(async (data, context) => {
    try {
        // Check if the request is authenticated
        if (!context.auth) {
            throw new functions.https.HttpsError(
                'unauthenticated',
                'The function must be called while authenticated.'
            );
        }

        // Check if the user is an admin
        const adminDoc = await admin.firestore()
            .collection('admins')
            .doc(context.auth.uid)
            .get();

        if (!adminDoc.exists) {
            throw new functions.https.HttpsError(
                'permission-denied',
                'Only admins can delete users.'
            );
        }

        const { uid } = data;
        if (!uid) {
            throw new functions.https.HttpsError(
                'invalid-argument',
                'The function must be called with a user UID.'
            );
        }

        // List of collections to clean up
        const collections = [
            'billing', 'fave', 'menuItems', 'notifications', 'orders',
            'students', 'system', 'users', 'usersfave', 'vendors'
        ];

        // Helper to delete all docs in a collection where field == uid
        async function deleteDocsByField(collection, field, value, batch) {
            const snapshot = await admin.firestore().collection(collection).where(field, '==', value).get();
            snapshot.forEach(doc => batch.delete(doc.ref));
        }

        // Batch delete for all collections and both field types
        const batch = admin.firestore().batch();
        for (const col of collections) {
            await deleteDocsByField(col, 'uid', uid, batch);
            await deleteDocsByField(col, 'userId', uid, batch);
        }
        await batch.commit();

        // Delete the user from Firebase Auth
        await admin.auth().deleteUser(uid);

        return { success: true, message: 'User and all related data deleted.' };
    } catch (error) {
        console.error('Error in deleteUser function:', error);
        // If it's already an HttpsError, rethrow it
        if (error instanceof functions.https.HttpsError) {
            throw error;
        }
        // Otherwise, wrap it in an HttpsError
        throw new functions.https.HttpsError(
            'internal',
            'An error occurred while deleting the user and their data'
        );
    }
}); 