import { describe, expect, it } from 'vitest'
import { checkJava } from './javaCheck'

describe('checkJava', () => {
  it('passes code with its brackets, strings and comments in order', () => {
    expect(
      checkJava(
        [
          '// a comment with ( and "',
          'var request = Map.of("id", "a)b", "n", \'x\');',
          '/* a block',
          '   with { */',
          'if (request.isEmpty()) { return null; }',
          'return services.grpc("a.v1.S", "M", request);',
        ].join('\n'),
      ),
    ).toEqual([])
  })

  it('says that there is nothing to run when it is empty or only comments', () => {
    expect(checkJava('')).toEqual(['Escriba el código de la acción: solo hay comentarios o está vacío.'])
    expect(checkJava('  \n// nada\n/* nada */')).toHaveLength(1)
  })

  it('finds a string that is never closed, with its line', () => {
    expect(checkJava('var a = 1;\nvar b = "hola;')).toEqual(['Línea 2: falta cerrar las comillas «"».'])
    expect(checkJava("var c = 'x;")).toEqual(["Línea 1: falta cerrar las comillas «'»."])
  })

  it('does not take an escaped quote as the end of a string', () => {
    expect(checkJava('var a = "di \\"hola\\"";')).toEqual([])
  })

  it('finds a block comment that is never closed', () => {
    expect(checkJava('var a = 1;\n/* sin cerrar')).toEqual(['Línea 2: el comentario «/*» no se cierra con «*/».'])
  })

  it('finds brackets that are never closed, closed without opening, or crossed', () => {
    expect(checkJava('if (a) {\n  b();')).toEqual(['Línea 1: falta cerrar «{» con «}».'])
    expect(checkJava('a();\n)')).toEqual(['Línea 2: «)» no tiene su «(».'])
    expect(checkJava('foo(\n]')).toEqual(expect.arrayContaining(['Línea 2: «]» no cierra a «(» de la línea 1.']))
  })

  it('reports every mistake at once', () => {
    expect(checkJava('a(\nb = "x\n{').length).toBe(3)
  })
})
