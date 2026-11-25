/**
 * The app's Firebase on the LOCAL emulators, for the browser proofs that need a person signed in (F93,
 * test/visual/switchesOnTheEmulator.mjs). It takes the place of public/js/firebase-init.js in the page of the proof and
 * nowhere else: the same three exports, the login and the database pointed at 127.0.0.1, and the way to sign in the proof's own
 * test account (made by the proof in the emulator, never a real one).
 */
import { initializeApp } from 'firebase/app'
import { getAuth, connectAuthEmulator, signInWithEmailAndPassword } from 'firebase/auth'
import { getFirestore, connectFirestoreEmulator } from 'firebase/firestore'

const world = window.__proofWorld

const app = initializeApp({ apiKey: 'demo-key', projectId: world.project, authDomain: `${world.project}.firebaseapp.com` })
const auth = getAuth(app)
connectAuthEmulator(auth, `http://127.0.0.1:${world.authPort}`, { disableWarnings: true })
const db = getFirestore(app)
connectFirestoreEmulator(db, '127.0.0.1', world.firestorePort)

/**
 * Signs the proof's test account in; the browser keeps the session, so the pages of the app opened after it start signed in.
 * Called once by the proof, on a page of its own, BEFORE the app is opened: the app must not wait for it (a module that waits
 * at its top would make the app's own start miss the page's «ready» event).
 */
export const signInTheProofAccount = () => signInWithEmailAndPassword(auth, world.account.name, world.account.word).then(() => true)

export { app, auth, db }
