/**
 * pages.config.js - Page routing configuration
 * 
 * This file is AUTO-GENERATED. Do not add imports or modify PAGES manually.
 * Pages are auto-registered when you create files in the ./pages/ folder.
 * 
 * THE ONLY EDITABLE VALUE: mainPage
 * This controls which page is the landing page (shown when users visit the app).
 * 
 * Example file structure:
 * 
 *   import HomePage from './pages/HomePage';
 *   import Dashboard from './pages/Dashboard';
 *   import Settings from './pages/Settings';
 *   
 *   export const PAGES = {
 *       "HomePage": HomePage,
 *       "Dashboard": Dashboard,
 *       "Settings": Settings,
 *   }
 *   
 *   export const pagesConfig = {
 *       mainPage: "HomePage",
 *       Pages: PAGES,
 *   };
 * 
 * Example with Layout (wraps all pages):
 *
 *   import Home from './pages/Home';
 *   import Settings from './pages/Settings';
 *   import __Layout from './Layout.jsx';
 *
 *   export const PAGES = {
 *       "Home": Home,
 *       "Settings": Settings,
 *   }
 *
 *   export const pagesConfig = {
 *       mainPage: "Home",
 *       Pages: PAGES,
 *       Layout: __Layout,
 *   };
 *
 * To change the main page from HomePage to Dashboard, use find_replace:
 *   Old: mainPage: "HomePage",
 *   New: mainPage: "Dashboard",
 *
 * The mainPage value must match a key in the PAGES object exactly.
 */
import AIAssistant from './pages/AIAssistant';
import Admin from './pages/Admin';
import AdminVerifications from './pages/AdminVerifications';
import Chat from './pages/Chat';
import FindJobs from './pages/FindJobs';
import Help from './pages/Help';
import Home from './pages/Home';
import JobChat from './pages/JobChat';
import JobDetails from './pages/JobDetails';
import JobHeatmap from './pages/JobHeatmap';
import JobHistory from './pages/JobHistory';
import KYC from './pages/KYC';
import MyJobs from './pages/MyJobs';
import NotificationSettings from './pages/NotificationSettings';
import Notifications from './pages/Notifications';
import Onboarding from './pages/Onboarding';
import PostJob from './pages/PostJob';
import Profile from './pages/Profile';
import Subscription from './pages/Subscription';
import Terms from './pages/Terms';
import Wallet from './pages/Wallet';
import __Layout from './Layout.jsx';


export const PAGES = {
    "AIAssistant": AIAssistant,
    "Admin": Admin,
    "AdminVerifications": AdminVerifications,
    "Chat": Chat,
    "FindJobs": FindJobs,
    "Help": Help,
    "Home": Home,
    "JobChat": JobChat,
    "JobDetails": JobDetails,
    "JobHeatmap": JobHeatmap,
    "JobHistory": JobHistory,
    "KYC": KYC,
    "MyJobs": MyJobs,
    "NotificationSettings": NotificationSettings,
    "Notifications": Notifications,
    "Onboarding": Onboarding,
    "PostJob": PostJob,
    "Profile": Profile,
    "Subscription": Subscription,
    "Terms": Terms,
    "Wallet": Wallet,
}

export const pagesConfig = {
    mainPage: "Home",
    Pages: PAGES,
    Layout: __Layout,
};