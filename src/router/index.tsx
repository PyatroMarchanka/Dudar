import { BrowserRouter as Router, Switch, Route, Redirect } from "react-router-dom";
import { Dudar } from "../components/screens/Dudar";
import { About } from "../components/screens/About";
import { routes } from "./routes";
import { LoginPage } from "../components/screens/LoginPage";
import Admin from "../components/Admin";
import EDuda from "../components/screens/Eduda";
import { Playlists } from "../components/Playlist";
import { MyMelodies } from "../components/MyMelodies";
import { MelodyEditor } from "../components/MelodyEditor";
import RecognizeMelodyPage from "../components/RecognizeMelody";
import { ArticlesList } from "../components/Articles/ArticlesList";
import BlogAdmin from "../components/Articles/Admin/BlogAdmin";
import BlogUpdate from "../components/Articles/Admin/BlogUpdate";
import BlogAdminList from "../components/Articles/Admin/BlogAdminList";
import ArticlePage from "../components/Articles/ArticlePage";
import { ContactsPage } from "../components/screens/Contacts";
import { LearningBook } from "../components/LearningBook";
import { MetaTags } from "../components/SEO/MetaTags";
import { StructuredData } from "../components/SEO/StructuredData";
import { FluteLanding } from "../components/screens/FluteLanding";
import { isFluteBrand } from "../brand";
import { SongUpdateNotice } from "../components/SongUpdateNotice";
import { NotFound } from "../components/screens/NotFound";

export const AppRouter = () => {
  return (
    <Router>
      <MetaTags />
      <SongUpdateNotice />
      <StructuredData />
      <Switch>
        <Route exact path={`${routes.adminSongNotes}/:songId`}>
          <MelodyEditor />
        </Route>
        <Route path={routes.admin}>
          <Admin />
        </Route>
        <Route path={routes.contacts}>
          <ContactsPage />
        </Route>
        <Route path={routes.articleAdminList}>
          <BlogAdminList />
        </Route>
        <Route path={routes.learningBook}>
          <LearningBook />
        </Route>
        <Route path={`${routes.articleUpdate}/:id`}>
          <BlogUpdate />
        </Route>
        <Route path={routes.articleAdmin}>
          <BlogAdmin />
        </Route>
        <Route path={`${routes.article}/:lang/:slug`}>
          <ArticlePage />
        </Route>
        <Route exact path={routes.main}>
          {isFluteBrand ? <FluteLanding /> : <About />}
        </Route>
        <Route path={routes.app}>
          <Dudar />
        </Route>
        <Route path={routes.login}>
          <LoginPage />
        </Route>
        <Route path={routes.playlists}>
          <Playlists />
        </Route>
        <Route exact path={[routes.melodyEditor, `${routes.melodyEditor}/:id`]}>
          <MelodyEditor />
        </Route>
        <Route exact path={routes.melodyRecognize}>
          <RecognizeMelodyPage />
        </Route>
        <Route path={routes.melodies}>
          <MyMelodies />
        </Route>
        <Route path={routes.eduda}>
          <EDuda />
        </Route>
        <Route path={routes.logout}>Logout</Route>
        {/* /songs pages come from the server (functions/songs). If an older service
            worker served the app shell for them instead, open the player. */}
        <Route
          path={`${routes.songs}/:id`}
          render={({ match }) => <Redirect to={`${routes.app}/${routes.play}/${encodeURIComponent(match.params.id)}`} />}
        />
        <Redirect from={routes.songs} to={routes.playlists} />
        <Route>
          <NotFound />
        </Route>
      </Switch>
    </Router>
  );
};
