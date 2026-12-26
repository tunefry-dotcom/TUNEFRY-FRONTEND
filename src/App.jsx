import { lazy, Suspense } from 'react'
import { Routes, Route, Navigate } from 'react-router-dom'
import AppLayout from './components/layout/AppLayout'
import PublicLayout from './components/layout/PublicLayout'
import { AuthProvider } from './context/AuthContext'
import { InitialDataProvider } from './ssr/InitialData'
import ProtectedRoute from './components/ProtectedRoute'
import PlanGate from './components/PlanGate'
import ReleaseGate from './components/ReleaseGate'
import { FEATURES } from './lib/billing'
import ScrollToTop from './components/ScrollToTop'

import Home from './pages/public/Home'
import Services from './pages/public/Services'
import Pricing from './pages/public/Pricing'
import DailyPublic from './pages/public/DailyPublic'
import ReferEarnPublic from './pages/public/ReferEarnPublic'
import Terms from './pages/public/Terms'
import Privacy from './pages/public/Privacy'
import Refund from './pages/public/Refund'
import Artists from './pages/public/Artists'
import Trending from './pages/public/Trending'
import Distribution from './pages/public/Distribution'
import PlaylistPitching from './pages/public/PlaylistPitching'
import Callertune from './pages/public/Callertune'
import SongTransfer from './pages/public/SongTransfer'
import ContentId from './pages/public/ContentId'
import Contact from './pages/public/Contact'
import About from './pages/public/About'
import Article from './pages/public/Article'
import Reviews from './pages/public/Reviews'
import ReviewPage from './pages/public/ReviewPage'
import NotFound from './pages/public/NotFound'

import Login from './pages/auth/Login'
import Signup from './pages/auth/Signup'
import ForgotPassword from './pages/auth/ForgotPassword'

// Logged-in app pages only ever render in the browser (SPA shell), so they are
// code-split to keep the server-rendered public pages' JavaScript small.
const Checkout = lazy(() => import('./pages/public/Checkout'))

const Overview = lazy(() => import('./pages/Overview'))
const Stats = lazy(() => import('./pages/Stats'))
const Marketplace = lazy(() => import('./pages/Marketplace'))
const Withdrawal = lazy(() => import('./pages/Withdrawal'))
const Releases = lazy(() => import('./pages/Releases'))
const Connect = lazy(() => import('./pages/Connect'))
const ReferEarn = lazy(() => import('./pages/ReferEarn'))
const Profile = lazy(() => import('./pages/Profile'))
const PitchSong = lazy(() => import('./pages/PitchSong'))
const InstaLink = lazy(() => import('./pages/InstaLink'))
const ClaimRemoval = lazy(() => import('./pages/ClaimRemoval'))
const ProfileMismatch = lazy(() => import('./pages/ProfileMismatch'))
const YourPlan = lazy(() => import('./pages/YourPlan'))

const Daily = lazy(() => import('./pages/daily/Daily'))
const AiBlog = lazy(() => import('./pages/daily/AiBlog'))

const ReleaseDetail = lazy(() => import('./pages/ReleaseDetail'))
const SongUpload = lazy(() => import('./pages/upload/SongUpload'))
const AlbumUpload = lazy(() => import('./pages/upload/AlbumUpload'))
const NewSong = lazy(() => import('./pages/upload/NewSong'))
const NewAlbum = lazy(() => import('./pages/upload/NewAlbum'))
const TransferSong = lazy(() => import('./pages/upload/TransferSong'))
const TransferAlbum = lazy(() => import('./pages/upload/TransferAlbum'))
const SubmissionRules = lazy(() => import('./pages/upload/SubmissionRules'))

const Help = lazy(() => import('./pages/help/Help'))
const HelpAccount = lazy(() => import('./pages/help/HelpAccount'))
const HelpDistribution = lazy(() => import('./pages/help/HelpDistribution'))
const HelpRoyalties = lazy(() => import('./pages/help/HelpRoyalties'))
const HelpTechnical = lazy(() => import('./pages/help/HelpTechnical'))

const SecretPanel = lazy(() => import('./pages/admin/SecretPanel'))

// The router comes from the entry point: BrowserRouter in entry-client.jsx,
// StaticRouter in entry-server.jsx.
export default function App({ initialData = null }) {
  return (
      <AuthProvider>
      <InitialDataProvider value={initialData}>
      <ScrollToTop />
      <Suspense fallback={null}>
      <Routes>
        {/* Public / marketing routes */}
        <Route element={<PublicLayout />}>
          <Route path="/" element={<Home />} />
          <Route path="/services" element={<Services />} />
          <Route path="/pricing" element={<Pricing />} />
          <Route path="/daily-public" element={<DailyPublic />} />
          <Route path="/refer-earn-public" element={<ReferEarnPublic />} />
          <Route path="/terms" element={<Terms />} />
          <Route path="/privacy" element={<Privacy />} />
          <Route path="/refund" element={<Refund />} />
          <Route path="/artists" element={<Artists />} />
          <Route path="/trending" element={<Trending />} />
          <Route path="/distribution" element={<Distribution />} />
          <Route path="/playlist-pitching" element={<PlaylistPitching />} />
          <Route path="/callertune" element={<Callertune />} />
          <Route path="/song-transfer" element={<SongTransfer />} />
          <Route path="/content-id" element={<ContentId />} />
          <Route path="/contact" element={<Contact />} />
          <Route path="/about" element={<About />} />
          <Route path="/article/:slug" element={<Article />} />
          <Route path="/reviews" element={<Reviews />} />
          <Route path="/reviews/:slug" element={<ReviewPage />} />
          <Route path="*" element={<NotFound />} />
        </Route>

        {/* Old homepage URL: Vercel answers it with a permanent redirect; this covers in-app links. */}
        <Route path="/home" element={<Navigate to="/" replace />} />

        {/* Auth routes — standalone, no layout */}
        <Route path="/login" element={<Login />} />
        <Route path="/signup" element={<Signup />} />
        <Route path="/forgot-password" element={<ForgotPassword />} />
        <Route path="/checkout" element={<Checkout />} />

        {/* Dashboard routes — with right panel */}
        <Route element={<ProtectedRoute><AppLayout showRightPanel /></ProtectedRoute>}>
          <Route path="/dashboard" element={<Overview />} />
          <Route path="/releases" element={<Releases />} />
          <Route path="/connect" element={<Connect />} />
          <Route path="/refer" element={<ReferEarn />} />
          <Route path="/profile" element={<Profile />} />
          <Route path="/instalink" element={<PlanGate feature={FEATURES.INSTAGRAM_LINKING} title="Instagram linking"><InstaLink /></PlanGate>} />
          <Route path="/claim-removal" element={<ClaimRemoval />} />
          <Route path="/profile-mismatch" element={<ProfileMismatch />} />
          <Route path="/plan" element={<YourPlan />} />
          <Route path="/daily" element={<Daily />} />
          <Route path="/help" element={<Help />} />
          <Route path="/help/account" element={<HelpAccount />} />
          <Route path="/help/distribution" element={<HelpDistribution />} />
          <Route path="/help/royalties" element={<HelpRoyalties />} />
          <Route path="/help/technical" element={<HelpTechnical />} />
        </Route>

        {/* Dashboard routes — no right panel (more horizontal space) */}
        <Route element={<ProtectedRoute><AppLayout showRightPanel={false} /></ProtectedRoute>}>
          <Route path="/stats" element={<Stats />} />
          <Route path="/stats/track" element={<ReleaseDetail />} />
          <Route path="/releases/:submissionId" element={<ReleaseDetail />} />
          <Route path="/marketplace" element={<Marketplace />} />
          <Route path="/withdraw" element={<Withdrawal />} />
          <Route path="/daily/ai-blog" element={<AiBlog />} />
          <Route path="/upload/song" element={<SongUpload />} />
          <Route path="/upload/album" element={<AlbumUpload />} />
          <Route path="/upload/new-song" element={<PlanGate feature={FEATURES.RELEASE_SINGLE} title="Releasing a single"><ReleaseGate key="NewSong"><NewSong /></ReleaseGate></PlanGate>} />
          <Route path="/upload/new-album" element={<PlanGate feature={FEATURES.RELEASE_ALBUM} title="Album releases"><ReleaseGate key="NewAlbum"><NewAlbum /></ReleaseGate></PlanGate>} />
          <Route path="/upload/transfer-song" element={<PlanGate feature={FEATURES.TRANSFER_SINGLE} title="Song transfer & migration"><ReleaseGate key="TransferSong"><TransferSong /></ReleaseGate></PlanGate>} />
          <Route path="/upload/transfer-album" element={<PlanGate feature={FEATURES.TRANSFER_ALBUM} title="Album transfer & migration"><ReleaseGate key="TransferAlbum"><TransferAlbum /></ReleaseGate></PlanGate>} />
          <Route path="/submission-rules" element={<SubmissionRules />} />
          <Route path="/pitch-song" element={<PlanGate feature={FEATURES.PLAYLIST_PITCHING} title="Playlist & radio pitching"><PitchSong /></PlanGate>} />
        </Route>

        {/* Admin panel — standalone, secret-gated, no user auth required */}
        <Route path="/secret-panel" element={<SecretPanel />} />

      </Routes>
      </Suspense>
      </InitialDataProvider>
      </AuthProvider>
  )
}
