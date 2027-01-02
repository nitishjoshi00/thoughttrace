import { useEffect, useState, useSyncExternalStore } from 'react';
import { BrowserRouter, Link, Route, Routes, useLocation } from 'react-router-dom';
import { snapshot, subscribe } from './notebook';
import { EXAMPLES } from './examples';
import Broke, { Net } from './Broke';
import Icon from './Icon';
import Search from './Search';
import Sidebar, { Brand } from './Sidebar';
import Home from './pages/Home';
import How from './pages/How';
import Problem, { Shared } from './pages/Problem';
import Product from './pages/Product';
import Review from './pages/Review';
import Overview from './pages/Overview';
import Built from './pages/Built';

const NAMES = { '/how': 'How it works', '/built': 'Behind it', '/product': 'As a product', '/review': 'Come back to', '/overview': 'Overview' };
function titleOf(path, book) {
  const id = path.split('/')[2];
  const name = NAMES[path] || (path.startsWith('/review/') && 'Still know it?') || [...book.problems, ...EXAMPLES].find((p) => p.id === id)?.title;
  return name ? `${name} - ThoughtTrace` : 'ThoughtTrace, a friend who helps you clean up the mess';
}

function Shell() {
  const book = useSyncExternalStore(subscribe, snapshot);
  const { pathname } = useLocation();
  const [menu, setMenu] = useState(false); // only on small screens
  const [search, setSearch] = useState(false);

  const title = titleOf(pathname, book);
  useEffect(() => {
    document.title = title;
  }, [title]);
  useEffect(() => {
    scrollTo(0, 0); // in braces, because newer browsers return something here, and React would take it for the clean-up
  }, [pathname]);
  useEffect(() => {
    const key = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearch(true);
      }
      if (e.key === 'Escape') setMenu(false);
    };
    addEventListener('keydown', key);
    return () => removeEventListener('keydown', key);
  }, []);

  return (
    <div className="app">
      <header className="bar">
        <button type="button" className="round" aria-label="Open the menu" aria-expanded={menu} onClick={() => setMenu(true)}>
          <Icon name="menu" />
        </button>
        <Brand />
        <button type="button" className="round" aria-label="Search" onClick={() => setSearch(true)}>
          <Icon name="search" />
        </button>
      </header>
      <Sidebar book={book} open={menu} close={() => setMenu(false)} search={() => setSearch(true)} />
      {menu && <div className="shade" onClick={() => setMenu(false)} />}
      <main>
        <Net key={pathname}>
          <Routes>
            <Route path="/" element={<Home book={book} />} />
            <Route path="/problem/:id" element={<Problem key={pathname} book={book} />} />
            <Route path="/example/:id" element={<Problem key={pathname} book={book} />} />
            <Route path="/shared/:id" element={<Shared key={pathname} book={book} />} />
            <Route path="/how" element={<How />} />
            <Route path="/product" element={<Product />} />
            <Route path="/review" element={<Review book={book} />} />
            <Route path="/review/:id" element={<Review key={pathname} book={book} />} />
            <Route path="/overview" element={<Overview book={book} />} />
            <Route path="/built" element={<Built />} />
            <Route
              path="*"
              element={
                <div className="page">
                  <h1>This page is empty.</h1>
                  <p className="lead">The link has a mistake in it, or the page was deleted.</p>
                  <p className="onward">
                    <Link className="btn" to="/">
                      Back to the notebook
                    </Link>
                    <Link to="/example/moon">Look into a finished page</Link>
                  </p>
                </div>
              }
            />
          </Routes>
        </Net>
      </main>
      {search && <Search book={book} close={() => setSearch(false)} />}
      {book.toast && (
        <p className="toast" role="status">
          {book.toast.text}
          {book.toast.undo && (
            <button type="button" onClick={book.toast.undo}>
              Undo
            </button>
          )}
        </p>
      )}
    </div>
  );
}

// Outside of the shell, so that the form still opens when the shell has fallen over.
function Report() {
  const { report } = useSyncExternalStore(subscribe, snapshot);
  return report && <Broke about={report.about} />;
}

export default function App() {
  return (
    <BrowserRouter>
      <Net>
        <Shell />
      </Net>
      <Report />
    </BrowserRouter>
  );
}
