import {
  collection,
  addDoc,
  updateDoc,
  deleteDoc,
  doc,
  getDocs,
  query,
  where,
  orderBy,
  onSnapshot,
  Timestamp,
  getDoc,
} from "firebase/firestore";
import { db } from "../config/firebase";
import type { Project, TimeSession, CreateProjectData } from "../types";

const PROJECTS_COLLECTION = "projects";
const SESSIONS_COLLECTION = "sessions";

// Helper function to convert Firestore timestamp to Date
const timestampToDate = (timestamp: any): Date => {
  return timestamp?.toDate() || new Date();
};

// Helper function to convert Date to Firestore timestamp
const dateToTimestamp = (date: Date): Timestamp => {
  return Timestamp.fromDate(date);
};

export class FirebaseService {
  // Projects CRUD operations
  static async createProject(data: CreateProjectData): Promise<Project> {
    const now = new Date();
    const projectData = {
      name: data.name,
      description: data.description,
      status: "active" as const,
      createdAt: dateToTimestamp(now),
      endedAt: null,
      totalTime: 0,
    };

    const docRef = await addDoc(
      collection(db, PROJECTS_COLLECTION),
      projectData
    );

    return {
      id: docRef.id,
      ...data,
      status: "active",
      createdAt: now,
      endedAt: null,
      totalTime: 0,
    };
  }

  static async getAllProjects(): Promise<Project[]> {
    const querySnapshot = await getDocs(
      query(collection(db, PROJECTS_COLLECTION), orderBy("createdAt", "desc"))
    );

    return querySnapshot.docs.map((doc) => ({
      id: doc.id,
      name: doc.data().name,
      description: doc.data().description,
      status: doc.data().status,
      createdAt: timestampToDate(doc.data().createdAt),
      endedAt: doc.data().endedAt ? timestampToDate(doc.data().endedAt) : null,
      totalTime: doc.data().totalTime || 0,
    }));
  }

  static async updateProject(
    id: string,
    updates: Partial<Project>
  ): Promise<void> {
    const docRef = doc(db, PROJECTS_COLLECTION, id);
    const updateData: any = { ...updates };

    // Convert dates to timestamps
    if (updateData.createdAt) {
      updateData.createdAt = dateToTimestamp(updateData.createdAt);
    }
    if (updateData.endedAt) {
      updateData.endedAt = dateToTimestamp(updateData.endedAt);
    }

    await updateDoc(docRef, updateData);
  }

  static async deleteProject(id: string): Promise<void> {
    // First delete all sessions for this project
    await this.deleteAllSessionsForProject(id);

    // Then delete the project
    await deleteDoc(doc(db, PROJECTS_COLLECTION, id));
  }

  // Time Sessions CRUD operations
  static async createSession(projectId: string): Promise<TimeSession> {
    const now = new Date();
    const sessionData = {
      projectId,
      startTime: dateToTimestamp(now),
      endTime: null,
      duration: 0,
      isActive: true,
      date: now.toISOString().split("T")[0], // YYYY-MM-DD
    };

    const docRef = await addDoc(
      collection(db, SESSIONS_COLLECTION),
      sessionData
    );

    return {
      id: docRef.id,
      projectId,
      startTime: now,
      endTime: null,
      duration: 0,
      isActive: true,
      date: sessionData.date,
    };
  }

  static async endSession(sessionId: string): Promise<void> {
    const now = new Date();
    const sessionRef = doc(db, SESSIONS_COLLECTION, sessionId);

    // Get current session to calculate duration
    const sessionDoc = await getDoc(sessionRef);
    if (!sessionDoc.exists()) return;

    const sessionData = sessionDoc.data();
    const startTime = timestampToDate(sessionData.startTime);
    const duration = now.getTime() - startTime.getTime();

    await updateDoc(sessionRef, {
      endTime: dateToTimestamp(now),
      duration,
      isActive: false,
    });

    // Update project total time
    await this.updateProjectTotalTime(sessionData.projectId);
  }

  static async getSessionsForProject(
    projectId: string
  ): Promise<TimeSession[]> {
    const querySnapshot = await getDocs(
      query(
        collection(db, SESSIONS_COLLECTION),
        where("projectId", "==", projectId)
      )
    );

    return querySnapshot.docs.map((doc) => ({
      id: doc.id,
      projectId: doc.data().projectId,
      startTime: timestampToDate(doc.data().startTime),
      endTime: doc.data().endTime ? timestampToDate(doc.data().endTime) : null,
      duration: doc.data().duration || 0,
      isActive: doc.data().isActive || false,
      date: doc.data().date,
    }));
  }

  static async getActiveSession(
    projectId: string
  ): Promise<TimeSession | null> {
    const querySnapshot = await getDocs(
      query(
        collection(db, SESSIONS_COLLECTION),
        where("projectId", "==", projectId),
        where("isActive", "==", true)
      )
    );

    if (querySnapshot.empty) return null;

    const doc = querySnapshot.docs[0];
    return {
      id: doc.id,
      projectId: doc.data().projectId,
      startTime: timestampToDate(doc.data().startTime),
      endTime: doc.data().endTime ? timestampToDate(doc.data().endTime) : null,
      duration: doc.data().duration || 0,
      isActive: doc.data().isActive || false,
      date: doc.data().date,
    };
  }

  // Get all sessions for a project within a date range
  static async getSessionsByDateRange(
    projectId: string,
    startDate: Date,
    endDate: Date
  ): Promise<TimeSession[]> {
    try {
      const querySnapshot = await getDocs(
        query(
          collection(db, SESSIONS_COLLECTION),
          where("projectId", "==", projectId),
          where("startTime", ">=", dateToTimestamp(startDate)),
          where("startTime", "<=", dateToTimestamp(endDate))
        )
      );

      return querySnapshot.docs.map((doc) => ({
        id: doc.id,
        projectId: doc.data().projectId,
        startTime: timestampToDate(doc.data().startTime),
        endTime: doc.data().endTime
          ? timestampToDate(doc.data().endTime)
          : null,
        duration: doc.data().duration || 0,
        isActive: doc.data().isActive || false,
        date: doc.data().date,
      }));
    } catch (error) {
      console.error("Error fetching sessions by date range:", error);
      throw error;
    }
  }

  // Get all completed sessions for a project (for history)
  static async getProjectSessionHistory(
    projectId: string
  ): Promise<TimeSession[]> {
    try {
      const querySnapshot = await getDocs(
        query(
          collection(db, SESSIONS_COLLECTION),
          where("projectId", "==", projectId),
          where("isActive", "==", false) // Only completed sessions
        )
      );

      const sessions = querySnapshot.docs.map((doc) => ({
        id: doc.id,
        projectId: doc.data().projectId,
        startTime: timestampToDate(doc.data().startTime),
        endTime: doc.data().endTime
          ? timestampToDate(doc.data().endTime)
          : null,
        duration: doc.data().duration || 0,
        isActive: doc.data().isActive || false,
        date: doc.data().date,
      }));

      // Sort by start time (newest first)
      return sessions.sort(
        (a, b) => b.startTime.getTime() - a.startTime.getTime()
      );
    } catch (error) {
      console.error("Error fetching project session history:", error);
      throw error;
    }
  }

  private static async updateProjectTotalTime(
    projectId: string
  ): Promise<void> {
    const sessions = await this.getSessionsForProject(projectId);
    const totalTime = sessions.reduce(
      (sum, session) => sum + session.duration,
      0
    );

    await this.updateProject(projectId, { totalTime });
  }

  private static async deleteAllSessionsForProject(
    projectId: string
  ): Promise<void> {
    const querySnapshot = await getDocs(
      query(
        collection(db, SESSIONS_COLLECTION),
        where("projectId", "==", projectId)
      )
    );

    const deletePromises = querySnapshot.docs.map((doc) => deleteDoc(doc.ref));
    await Promise.all(deletePromises);
  }

  // Real-time listeners
  static subscribeToProjects(
    callback: (projects: Project[]) => void
  ): () => void {
    return onSnapshot(
      query(collection(db, PROJECTS_COLLECTION), orderBy("createdAt", "desc")),
      (snapshot) => {
        const projects = snapshot.docs.map((doc) => ({
          id: doc.id,
          name: doc.data().name,
          description: doc.data().description,
          status: doc.data().status,
          createdAt: timestampToDate(doc.data().createdAt),
          endedAt: doc.data().endedAt
            ? timestampToDate(doc.data().endedAt)
            : null,
          totalTime: doc.data().totalTime || 0,
        }));
        callback(projects);
      }
    );
  }
}
