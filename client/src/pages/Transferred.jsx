import StudentStatusList from '../components/StudentStatusList.jsx';

export default function Transferred() {
  return (
    <StudentStatusList
      status="transferred"
      title="Transferred Students"
      subtitle="Students who have transferred out of the school"
      emptyText="Students you transfer from the Students List will appear here."
      icon="swap"
      extraColumns={[
        { key: 'transfer_date', label: 'Transfer Date' },
        { key: 'transfer_to_school', label: 'Transferred To' },
        { key: 'transfer_reason', label: 'Reason' },
      ]}
    />
  );
}
