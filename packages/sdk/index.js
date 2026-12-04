import { greeting } from '__CORE_PACKAGE__';

export function hello(name = 'release lab') {
  return greeting(name);
}
