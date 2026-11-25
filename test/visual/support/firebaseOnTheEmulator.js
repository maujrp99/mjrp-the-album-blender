/**
 * The app's Firebase on the LOCAL emulators, for the browser proof that needs a person signed in on the BUILT site (F93,
 * test/visual/switchesOnTheBuiltSite.mjs). It takes the place of public/js/firebase-init.js in the build the proof makes, and
 * nowhere else: the same three exports, with the login and the database asked at the page's OWN address (the proof's server
 * hands those requests on to the emulators), so the content policy of the page stays as it is published.
 *
 * `window.__signInTheProofAccount(name, word)` signs in the test account the proof made in the login emulator (never a real
 * one). The app does not wait for it: the proof calls it on a page that is already open, and the browser keeps the session.
 */
import { initializeApp } from 'firebase/app'
import { getAuth, connectAuthEmulator, signInWithEmailAndPassword } from 'firebase/auth'
import { getFirestore, connectFirestoreEmulator } from 'firebase/firestore'

const PROJECT = 'demo-f93-proof'

const app = initializeApp({ apiKey: 'demo-key', projectId: PROJECT, authDomain: `${PROJECT}.firebaseapp.com` })
const auth = getAuth(app)
connectAuthEmulator(auth, window.location.origin, { disableWarnings: true })
const db = getFirestore(app)
connectFirestoreEmulator(db, window.location.hostname, Number(window.location.port))

window.__signInTheProofAccount = (name, word) => signInWithEmailAndPassword(auth, name, word).then(() => true)

export { app, auth, db }
