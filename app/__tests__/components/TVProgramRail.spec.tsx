import React from 'react';
import '@testing-library/jest-dom';
import { render, screen, cleanup, fireEvent } from '@testing-library/react';
import Movies from '../../__fixtures__/movies.json';
import { TVProgram } from '../../src/types/TVProgram';
import TVProgramRail from '../../src/components/TVProgramRail';

const mockNavigate = jest.fn();
const mockEmblaApi = {
    canScrollPrev: jest.fn(() => true),
    canScrollNext: jest.fn(() => true),
    on: jest.fn(),
    off: jest.fn(),
    scrollPrev: jest.fn(),
    scrollNext: jest.fn(),
    scrollTo: jest.fn(),
};

jest.mock('embla-carousel-react', () => ({
    __esModule: true,
    default: () => [jest.fn(), mockEmblaApi],
}));

jest.mock('../../src/services/apis/tv-app/tv-app.config.ts', () => ({
    tvAppApi: {
        config: {
            baseURL: '/base_url',
            isAPIMocked: true,
        },
    },
}));

jest.mock('react-router-dom', () => ({
    ...jest.requireActual('react-router-dom'),
    useNavigate: () => mockNavigate,
}));

// COMMENT: Just an example on how to test a component within the client-side app...

describe('TVProgramRail component', () => {
    let movieCollection: TVProgram[];

    beforeAll(() => {
        movieCollection = Movies.results as unknown as TVProgram[];
    });

    afterEach(() => {
        cleanup();
        mockEmblaApi.canScrollPrev.mockReturnValue(true);
        mockEmblaApi.canScrollNext.mockReturnValue(true);
    });

    afterAll(() => {
        jest.clearAllMocks();
    });

    it('announces loading and renders a row of decorative skeleton posters', () => {
        const component = render(<TVProgramRail title="dummy-movies" tvPrograms={movieCollection} tvProgramType="movie" isLoading />);

        expect(component.getByRole('status')).toHaveTextContent('Loading dummy-movies…');
        expect(component.getAllByTestId('skeleton')).toHaveLength(6);
        expect(component.container.querySelector('#movies-viewport')).toHaveAttribute('aria-busy', 'true');
        expect(component.getAllByTestId('skeleton')[0]).toHaveAttribute('aria-hidden', 'true');
    });

    it('should render the NotFound component if no items have provided', () => {
        const component = render(<TVProgramRail title="dummy-movies" tvPrograms={[]} tvProgramType="movie" />);

        expect(component.queryByTestId('not-found-component')).toBeInTheDocument();
    });

    it('should render a request error instead of an empty state', () => {
        render(<TVProgramRail title="Movies" tvPrograms={[]} tvProgramType="movie" hasError />);

        expect(screen.getByRole('alert')).toHaveTextContent('Could not load movies');
        expect(screen.queryByTestId('not-found-component')).not.toBeInTheDocument();
    });

    it('should render the N elements within the rail', () => {
        const component = render(<TVProgramRail title="dummy-movies" tvPrograms={movieCollection} tvProgramType="movie" />);

        expect(component.queryByTestId('skeleton')).not.toBeInTheDocument();
        expect(component.queryByTestId('not-found-component')).not.toBeInTheDocument();
        expect(screen.getByText('dummy-movies')).toBeInTheDocument();
        expect(component.container.querySelectorAll('[data-element="tv-program-rail-item"]').length).toBe(movieCollection.length);
    });

    it('renders accessible controls that move the rail', () => {
        render(<TVProgramRail title="Movies" tvPrograms={movieCollection} tvProgramType="movie" />);

        const previous = screen.getByRole('button', { name: 'Previous Movies' });
        const next = screen.getByRole('button', { name: 'Next Movies' });

        expect(previous).toHaveAttribute('aria-controls', 'movies-viewport');
        expect(next).toHaveAttribute('aria-controls', 'movies-viewport');
        fireEvent.click(previous);
        fireEvent.click(next);
        expect(mockEmblaApi.scrollPrev).toHaveBeenCalled();
        expect(mockEmblaApi.scrollNext).toHaveBeenCalled();
    });

    it('omits controls when the items fit in the viewport', () => {
        mockEmblaApi.canScrollPrev.mockReturnValue(false);
        mockEmblaApi.canScrollNext.mockReturnValue(false);

        render(<TVProgramRail title="Movies" tvPrograms={movieCollection} tvProgramType="movie" />);

        expect(screen.queryByRole('group', { name: 'Movies controls' })).not.toBeInTheDocument();
    });

    it('should perform operation when clicked on one item whithin a rail - navigate to /{tv-program-type}/{id}', () => {
        const [{ title, name, id }] = movieCollection;

        render(<TVProgramRail title="dummy-movies" tvPrograms={movieCollection} tvProgramType="movie" />);

        const tvProgramTitle = title || name;
        const tvProgramItemComponent = screen.getByTestId(`program_${tvProgramTitle}`);

        expect(tvProgramItemComponent).toBeTruthy();

        fireEvent.click(tvProgramItemComponent as HTMLElement);

        expect(mockNavigate).toHaveBeenCalledWith(`/movies/${id}`);
    });
});
