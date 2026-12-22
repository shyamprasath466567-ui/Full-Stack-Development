const Card = ({children,bg='bg-grey-100'}) => {
  return (
    <div className={`${bg}p-4 ${bg} rounded-lg shadow-md`}>
      {children}</div>
  )
}

export default Card
