def texto(query):
    if query is None:
        print("Error: No se encontraron datos para escribir en el TXT")
        return "Error"


    linea = (
        f"CONTROL: {query.get('no_control')} | "
        f"ALUMNO: {query.get('nombre')} {query.get('ap_paterno')} | "
        f"FECHA: {query.get('fecha')}\n"
    )


    with open("prueba.txt", "a", encoding="utf-8") as archivo:
        archivo.write(linea) # <--- Ahora sí, 'linea' es un STRING

    
    return "prueba.txt"