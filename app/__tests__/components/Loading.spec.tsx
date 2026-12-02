import React from 'react';
import '@testing-library/jest-dom';
import { render, screen } from '@testing-library/react';
import Loading from '../../src/layout/Loading';

describe('Loading', () => {
    it('announces a visible loading status and hides its spinner from assistive technology', () => {
        render(<Loading />);

        const status = screen.getByRole('status');
        expect(status).toHaveTextContent('Loading…');
        expect(status.querySelector('[aria-hidden="true"]')).toBeInTheDocument();
    });
});
