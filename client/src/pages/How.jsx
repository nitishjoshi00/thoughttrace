import { Link } from 'react-router-dom';
import Break from '../Break';
import Tour from '../Tour';

export default function How() {
  return (
    <div className="page how">
      <h1>How it works</h1>
      <Tour />
      <p className="onward">
        <Link className="btn" to="/">
          Start a page
        </Link>
        <Link to="/example/slow-orders">Look into a finished one</Link>
      </p>
      <Break />
      <p className="onward">
        <Link to="/built">Every problem on the way, with the code that solved it</Link>
      </p>
    </div>
  );
}
