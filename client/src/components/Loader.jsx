const Loader = ({ message = 'Loading...' }) => (
  <div className="loader-wrap">
    <div className="spinner" />
    <span>{message}</span>
  </div>
);

export default Loader;
