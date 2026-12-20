/**
 * What the Painel uses to save the map of genres (F120, S-93): the repository that writes `published/genres`.
 */
import { publishedGenresWriter } from '../../repositories/publishedGenres.js'

export const genresWriter = () => publishedGenresWriter()
