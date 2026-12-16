import 'server-only'
import { cookies } from 'next/headers'
import { asLang, LANG_COOKIE } from './text'

export const getLang = async () => asLang((await cookies()).get(LANG_COOKIE)?.value)
