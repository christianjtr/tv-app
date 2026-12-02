import React from 'react';
import './Loading.css';

const Loading: React.FC = (): React.ReactElement => {
    return (
        <div className="app-loading" data-cy="loading" role="status">
            <span className="app-loading__spinner" aria-hidden="true"></span>
            <span>Loading…</span>
        </div>
    );
};

export default Loading;
